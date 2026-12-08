import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TUNING } from '@/config/physics';
import { input } from '@/systems/InputManager';
import { sfx } from '@/core/sfx';
import { approach } from '@/utils/math';
import { gravityOffset, awayVelocity, towardSurface, flippedBodyOffsetY, type GravitySign } from '@/utils/gravity';
import type { PlayerSpec } from '@/content/player';

export const PLAYER_ANIM = {
  idle: 'player-idle',
  run: 'player-run',
  jump: 'player-jump',
  fall: 'player-fall',
  hurt: 'player-hurt',
} as const;

/**
 * The reference character controller.
 *
 * The feel comes from four things working together:
 *   1. acceleration toward a target speed (not instant velocity)
 *   2. a variable-height jump (release early to cut the jump)
 *   3. coyote time (jump shortly after leaving a ledge)
 *   4. a jump buffer (press slightly before landing)
 *
 * All numbers live in src/config/physics.ts and are live-editable with `~`.
 *
 * Want your own hero? Subclass this in src/content/player.ts and override
 * `update()` — see docs/EXTENDING.md.
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly spec: PlayerSpec;
  dead = false;

  private coyote = 0;
  private buffer = 0;
  private jumpCutDone = true;
  private invulnUntil = 0;
  private facing = 1;
  private visualLockUntil = 0;
  private wasGrounded = false;
  private meleeUntil = 0;
  private nextMeleeAt = 0;
  gravitySign: GravitySign = 1;
  gravityUnlocked = false;
  private nextFlipAt = 0;
  private ignoreGroundUntil = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, spec: PlayerSpec) {
    super(scene, x, y, spec.texture, spec.anims.idle[0] ?? 0);
    this.spec = spec;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(DEPTH.player);
    this.body.setSize(spec.body.width, spec.body.height);
    this.body.setOffset(spec.body.offsetX, spec.body.offsetY);
    this.body.setCollideWorldBounds(false);
    this.play(PLAYER_ANIM.idle);
  }

  /** Facing direction: 1 = right, -1 = left. */
  get direction(): number {
    return this.facing;
  }

  get grounded(): boolean {
    return this.gravitySign === 1
      ? this.body.blocked.down || this.body.touching.down
      : this.body.blocked.up || this.body.touching.up;
  }

  canFlipGravity(time: number): boolean {
    return this.gravityUnlocked && !this.dead && time >= this.nextFlipAt;
  }

  /** Flip only this player. World gravity and enemy gravity stay unchanged. */
  flipGravity(time: number): boolean {
    if (!this.canFlipGravity(time)) return false;
    this.gravitySign = this.gravitySign === 1 ? -1 : 1;
    this.nextFlipAt = time + 400;
    this.ignoreGroundUntil = time + 100;
    this.coyote = this.buffer = 0;
    this.jumpCutDone = true;
    this.wasGrounded = false;
    this.body.setVelocityY(0);
    this.body.setGravityY(gravityOffset(this.gravitySign, TUNING.gravity));
    this.setFlipY(this.gravitySign === -1);
    this.body.setOffset(this.spec.body.offsetX, flippedBodyOffsetY(this.gravitySign, this.frame.height, this.spec.body.height, this.spec.body.offsetY));
    return true;
  }

  isInvulnerable(time: number): boolean {
    return time < this.invulnUntil;
  }

  override update(time: number, delta: number): void {
    if (this.dead) return;

    const dt = Math.min(delta, 40) / 1000;
    this.body.setGravityY(gravityOffset(this.gravitySign, TUNING.gravity));
    const onGround = time >= this.ignoreGroundUntil && this.grounded;

    // Terminal velocity is enforced here so the tuning panel can change it.
    this.body.setMaxVelocity(TUNING.maxRun * 2.2, TUNING.maxFall);

    // --- coyote time + jump buffer -------------------------------------
    this.coyote = onGround ? TUNING.coyoteMs : Math.max(0, this.coyote - delta);
    if (input.consumeJump()) this.buffer = TUNING.jumpBufferMs;
    else this.buffer = Math.max(0, this.buffer - delta);

    // --- horizontal movement -------------------------------------------
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const target = dir * TUNING.maxRun;
    const accel = onGround ? (dir !== 0 ? TUNING.runAccel : TUNING.runDecel) : TUNING.airAccel;
    this.body.setVelocityX(approach(this.body.velocity.x, target, accel * dt));

    if (dir !== 0 && !this.isMeleeActive(time)) {
      this.facing = dir;
      this.setFlipX(dir < 0);
    }

    // --- jump ------------------------------------------------------------
    // A grounded jump wins. If there is no coyote time left, the subclass gets
    // a chance to spend the press on an air jump instead.
    if (this.buffer > 0) {
      if (this.coyote > 0) {
        this.body.setVelocityY(awayVelocity(this.gravitySign, TUNING.jumpVelocity));
        sfx.play('jump');
        this.buffer = 0;
        this.coyote = 0;
        this.jumpCutDone = false;
      } else if (this.tryAirJump()) {
        this.buffer = 0;
        this.jumpCutDone = false;
      }
    }

    // Release early => shorter hop. Only cut once per jump.
    if (!input.jumpHeld && !this.jumpCutDone && towardSurface(this.gravitySign, this.body.velocity.y) < 0) {
      this.body.setVelocityY(this.body.velocity.y * TUNING.jumpCut);
      this.jumpCutDone = true;
    }

    // --- animation -------------------------------------------------------
    const vx = Math.abs(this.body.velocity.x);
    if (onGround && !this.wasGrounded && towardSurface(this.gravitySign, this.body.velocity.y) >= 0 && time >= this.visualLockUntil && this.spec.texture === 'guardian') {
      this.play('guardian-land', true);
      this.visualLockUntil = time + 90;
    }
    this.wasGrounded = onGround;
    if (time < this.visualLockUntil) {
      // Keep the short hurt/rescue/landing pose.
    } else if (!onGround || towardSurface(this.gravitySign, this.body.velocity.y) < -20) {
      this.play(towardSurface(this.gravitySign, this.body.velocity.y) < 0 ? PLAYER_ANIM.jump : PLAYER_ANIM.fall, true);
    } else if (vx > 18) {
      this.play(PLAYER_ANIM.run, true);
    } else {
      this.play(PLAYER_ANIM.idle, true);
    }

    // --- invulnerability blink -------------------------------------------
    this.setAlpha(this.isInvulnerable(time) ? 0.45 + 0.25 * Math.sin(time / 55) : 1);
  }

  /** Starter blade: short active slash, then recovery. No energy cost. */
  beginMelee(time: number): boolean {
    if (this.dead || this.spec.texture !== 'guardian' || time < this.nextMeleeAt ||
        (time < this.visualLockUntil && this.anims.currentAnim?.key === PLAYER_ANIM.hurt)) return false;
    this.meleeUntil = time + 150;
    this.nextMeleeAt = time + 400;
    this.visualLockUntil = this.meleeUntil;
    this.play('guardian-slash', true);
    return true;
  }

  isMeleeActive(time: number): boolean {
    return !this.dead && time < this.meleeUntil;
  }

  blastPose(time: number): void {
    if(this.dead||time<this.visualLockUntil)return;
    this.play('guardian-blast',true);this.visualLockUntil=time+140;
  }

  rescuePose(time: number): void {
    if (this.dead || this.spec.texture !== 'guardian' || time < this.visualLockUntil) return;
    this.play('guardian-rescue', true);
    this.visualLockUntil = time + 180;
  }

  /** A stomp bounce. Refills the jump so chaining feels good. */
  bounce(strength = TUNING.stompBounce): void {
    this.body.setVelocityY(awayVelocity(this.gravitySign, strength));
    this.jumpCutDone = true;
  }

  /**
   * Extension hook for extra air jumps.
   *
   * The default does nothing. Override it in a `Player` subclass, apply your
   * own upward velocity, and return `true` when you have handled the press.
   * See docs/CHALLENGES.md, challenge 8.
   */
  protected tryAirJump(): boolean {
    return false;
  }

  springBounce(): void {
    this.body.setVelocityY(awayVelocity(this.gravitySign, TUNING.springVelocity));
    this.jumpCutDone = false;
  }

  /**
   * Take a hit. Returns false when still invulnerable (nothing happened).
   */
  hurt(fromX: number, time: number): boolean {
    if (this.dead || this.isInvulnerable(time)) return false;

    this.meleeUntil = 0;
    this.invulnUntil = time + TUNING.invulnMs;
    const away = this.x < fromX ? -1 : 1;
    this.body.setVelocity(away * TUNING.knockbackX, awayVelocity(this.gravitySign, TUNING.knockbackY));
    this.play(PLAYER_ANIM.hurt, true);
    this.visualLockUntil = time + 150;

    this.setTint(0xff8a8a);
    this.scene.time.delayedCall(150, () => this.clearTint());
    return true;
  }

  /** Death animation. The scene decides when to restart. */
  kill(): void {
    if (this.dead) return;
    this.dead = true;
    this.body.checkCollision.none = true;
    this.body.setVelocity(0, awayVelocity(this.gravitySign, 260));
    this.body.setAllowGravity(true);
    this.play(PLAYER_ANIM.hurt, true);
    this.setTint(0xff6b6b);
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      y: this.y - this.gravitySign * 48,
      duration: 550,
      delay: 120,
    });
  }
}
