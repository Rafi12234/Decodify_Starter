import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TUNING } from '@/config/physics';
import { ANIM_KEYS, CHARACTER_MANIFEST } from '@/content/assetManifest';
import { bus } from '@/core/EventBus';
import { input } from '@/systems/InputManager';
import {
  computeFlippedOffsetY,
  computeGravityOffsetY,
  computeJumpVelocity,
  isMovingAwayFromGravity,
  resolvePlayerAnimState,
} from '@/systems/PlayerPhysics';
import { approach } from '@/utils/math';
import type { PlayerSpec } from '@/content/player';
import type { GravityDirection, PlayerAnimState } from '@/types';

export const PLAYER_ANIM = {
  idle: 'player-idle',
  run: 'player-run',
  jump: 'player-jump',
  fall: 'player-fall',
  hurt: 'player-hurt',
  land: 'player-land',
  attack: 'player-attack',
  interact: 'player-interact',
  death: 'player-death',
} as const;

export interface PlayerVisualProfile {
  texture: string;
  defaultFrame?: string | number;
  scale?: number;
  body: { width: number; height: number; offsetX: number; offsetY: number };
  anims: Partial<Record<PlayerAnimState, string>>;
}

const GRAVITY_COOLDOWN_MS = 400;
const LAND_ANIM_MS = 100;
const HURT_ANIM_MS = 220;

/**
 * The Guardian character controller.
 *
 * Preserves the starter's responsive feel (acceleration, variable-height jump,
 * coyote time, jump buffer) and adds:
 *  - signed per-body gravity switching (`+1` floor / `-1` ceiling) without
 *    mutating world gravity
 *  - strict animation priority state machine:
 *    Death → Hurt → Attack → Interact → Landing → Jump/Fall → Running → Idle
 *  - clean visual profile hook for N6 once HYDROGEN's hero atlas is ready
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly spec: PlayerSpec;
  dead = false;

  /** Signed vertical gravity direction: +1 = normal (down), -1 = inverted (up). */
  gravityDir: GravityDirection = 1;
  /** Gated until Level 3 reactor (or Level 4 direct access). */
  gravityUnlocked = false;

  private coyote = 0;
  private buffer = 0;
  private jumpCutDone = true;
  private invulnUntil = 0;
  private facing: 1 | -1 = 1;
  private wasOnGround = false;

  private nextGravityFlipAt = 0;
  private hurtUntil = 0;
  private attackUntil = 0;
  private interactUntil = 0;
  private landUntil = 0;
  private currentAnimState: PlayerAnimState = 'idle';

  private bodyConfig: { width: number; height: number; offsetX: number; offsetY: number };
  private animMap: Record<PlayerAnimState, string> = {
    idle: PLAYER_ANIM.idle,
    run: PLAYER_ANIM.run,
    jump: PLAYER_ANIM.jump,
    fall: PLAYER_ANIM.fall,
    hurt: PLAYER_ANIM.hurt,
    land: PLAYER_ANIM.land,
    attack: PLAYER_ANIM.attack,
    interact: PLAYER_ANIM.interact,
    death: PLAYER_ANIM.death,
  };

  constructor(scene: Phaser.Scene, x: number, y: number, spec: PlayerSpec) {
    super(scene, x, y, spec.texture, spec.anims.idle[0] ?? 0);
    this.spec = spec;
    this.bodyConfig = { ...spec.body };

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(DEPTH.player);
    this.applyBodyBox();
    this.body.setCollideWorldBounds(false);

    // N6: Bind normalized Guardian hero atlas & animations when preloaded.
    const heroSpec = CHARACTER_MANIFEST.hero;
    if (scene.textures.exists(heroSpec.atlasKey)) {
      this.applyVisualProfile({
        texture: heroSpec.atlasKey,
        defaultFrame: 'idle-0',
        scale: heroSpec.displayScale,
        body: heroSpec.body,
        anims: {
          idle: ANIM_KEYS.hero.idle,
          run: ANIM_KEYS.hero.run,
          jump: ANIM_KEYS.hero.jump,
          fall: ANIM_KEYS.hero.fall,
          land: ANIM_KEYS.hero.land,
          attack: ANIM_KEYS.hero.slash,
          interact: ANIM_KEYS.hero.interact,
          hurt: ANIM_KEYS.hero.hurt,
          death: ANIM_KEYS.hero.hurt,
        },
      });
    } else {
      this.playStateAnim('idle');
    }
  }

  /** Facing direction: 1 = right, -1 = left. */
  get direction(): 1 | -1 {
    return this.facing;
  }

  /** Current priority-resolved animation state. */
  get animState(): PlayerAnimState {
    return this.currentAnimState;
  }

  /** True when standing on the active gravity surface (floor if +1, ceiling if -1). */
  get isGrounded(): boolean {
    return this.gravityDir > 0 ? this.body.blocked.down : this.body.blocked.up;
  }

  isInvulnerable(time: number): boolean {
    return time < this.invulnUntil;
  }

  /** Apply processed hero atlas, anim keys, and body box (used by N6). */
  applyVisualProfile(profile: PlayerVisualProfile): void {
    if (this.scene.textures.exists(profile.texture)) {
      this.setTexture(profile.texture, profile.defaultFrame);
    }
    if (typeof profile.scale === 'number') {
      this.setScale(profile.scale);
    }
    this.bodyConfig = { ...profile.body };
    this.animMap = { ...this.animMap, ...profile.anims };
    this.applyBodyBox();
    this.playStateAnim(this.currentAnimState, true);
  }

  private applyBodyBox(): void {
    const offsetY = computeFlippedOffsetY(
      this.height,
      this.bodyConfig.height,
      this.bodyConfig.offsetY,
      this.gravityDir,
    );
    this.body.setSize(this.bodyConfig.width, this.bodyConfig.height);
    this.body.setOffset(this.bodyConfig.offsetX, offsetY);
  }

  /** Trigger a priority-locked action animation (attack or rescue interact). */
  triggerActionAnim(state: 'attack' | 'interact', durationMs: number, time: number): void {
    if (this.dead) return;
    if (state === 'attack') {
      this.attackUntil = Math.max(this.attackUntil, time + durationMs);
    } else {
      this.interactUntil = Math.max(this.interactUntil, time + durationMs);
    }
  }

  /** Attempt to flip personal gravity. Returns true if flipped. */
  tryFlipGravity(time: number): boolean {
    if (this.dead || !this.gravityUnlocked) return false;
    if (time < this.nextGravityFlipAt) return false;

    this.nextGravityFlipAt = time + GRAVITY_COOLDOWN_MS;
    this.gravityDir = (this.gravityDir * -1) as GravityDirection;
    this.setFlipY(this.gravityDir < 0);
    this.applyBodyBox();

    this.body.setGravityY(computeGravityOffsetY(this.gravityDir, TUNING.gravity));
    this.body.setVelocityY(0);
    this.coyote = 0;
    this.buffer = 0;
    this.jumpCutDone = true;

    bus.emit('gravity:switched', {
      direction: this.gravityDir,
      x: this.x,
      y: this.y,
      cooldownMs: GRAVITY_COOLDOWN_MS,
    });
    return true;
  }

  /** Reset gravity to normal floor orientation (used on respawn/retry). */
  resetGravity(): void {
    this.gravityDir = 1;
    this.setFlipY(false);
    this.body.setGravityY(0);
    this.applyBodyBox();
  }

  override update(time: number, delta: number): void {
    if (this.dead) return;

    const dt = Math.min(delta, 40) / 1000;

    // Keep per-body gravity offset synced with live TUNING.gravity.
    this.body.setGravityY(computeGravityOffsetY(this.gravityDir, TUNING.gravity));

    // Allow full upward spring launch speed while still capping fall speed in the gravity direction.
    const maxVy = Math.max(TUNING.maxFall, TUNING.springVelocity + 120);
    this.body.setMaxVelocity(TUNING.maxRun * 2.2, maxVy);
    if (this.gravityDir > 0 && this.body.velocity.y > TUNING.maxFall) {
      this.body.setVelocityY(TUNING.maxFall);
    } else if (this.gravityDir < 0 && this.body.velocity.y < -TUNING.maxFall) {
      this.body.setVelocityY(-TUNING.maxFall);
    }

    // --- gravity flip input ---------------------------------------------
    if (input.consumeGravity()) {
      this.tryFlipGravity(time);
    }

    const onGround = this.isGrounded;
    if (!this.wasOnGround && onGround) {
      this.landUntil = time + LAND_ANIM_MS;
    }
    this.wasOnGround = onGround;

    // --- coyote time + jump buffer -------------------------------------
    this.coyote = onGround ? TUNING.coyoteMs : Math.max(0, this.coyote - delta);
    if (input.consumeJump()) this.buffer = TUNING.jumpBufferMs;
    else this.buffer = Math.max(0, this.buffer - delta);

    // --- horizontal movement -------------------------------------------
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const target = dir * TUNING.maxRun;
    const accel = onGround ? (dir !== 0 ? TUNING.runAccel : TUNING.runDecel) : TUNING.airAccel;
    this.body.setVelocityX(approach(this.body.velocity.x, target, accel * dt));

    if (dir !== 0) {
      this.facing = dir > 0 ? 1 : -1;
      this.setFlipX(dir < 0);
    }

    // --- jump ------------------------------------------------------------
    if (this.buffer > 0) {
      if (this.coyote > 0) {
        this.body.setVelocityY(computeJumpVelocity(this.gravityDir, TUNING.jumpVelocity));
        this.buffer = 0;
        this.coyote = 0;
        this.jumpCutDone = false;
        this.landUntil = 0;
        bus.emit('player:jumped', { x: this.x, y: this.y, gravity: this.gravityDir });
      } else if (this.tryAirJump()) {
        this.buffer = 0;
        this.jumpCutDone = false;
        this.landUntil = 0;
      }
    }

    // Release early => shorter hop. Only cut once per jump.
    if (
      !input.jumpHeld &&
      !this.jumpCutDone &&
      isMovingAwayFromGravity(this.body.velocity.y, this.gravityDir)
    ) {
      this.body.setVelocityY(this.body.velocity.y * TUNING.jumpCut);
      this.jumpCutDone = true;
    }

    // --- priority animation state machine -------------------------------
    const nextState = resolvePlayerAnimState({
      dead: this.dead,
      hurtActive: time < this.hurtUntil,
      attackActive: time < this.attackUntil,
      interactActive: time < this.interactUntil,
      landActive: time < this.landUntil,
      onGround,
      velocityX: this.body.velocity.x,
      velocityY: this.body.velocity.y,
      gravityDir: this.gravityDir,
    });
    this.playStateAnim(nextState);

    // --- invulnerability blink -------------------------------------------
    this.setAlpha(this.isInvulnerable(time) ? 0.45 + 0.25 * Math.sin(time / 55) : 1);
  }

  private playStateAnim(state: PlayerAnimState, force = false): void {
    if (!force && state === this.currentAnimState && this.anims.isPlaying) return;
    this.currentAnimState = state;

    const anims = this.scene.anims;
    const preferred = this.animMap[state];
    if (anims.exists(preferred)) {
      this.play(preferred, true);
      return;
    }

    // Safe fallback when using starter 8-frame sheet before N6 binds custom atlas.
    const fallback: PlayerAnimState =
      state === 'death' || state === 'hurt'
        ? 'hurt'
        : state === 'land' || state === 'interact' || state === 'attack'
          ? 'idle'
          : state;
    const fallbackKey = this.animMap[fallback];
    if (anims.exists(fallbackKey)) {
      this.play(fallbackKey, true);
    }
  }

  /** A stomp bounce (gravity-aware). Refills the jump so chaining feels good. */
  bounce(strength = TUNING.stompBounce): void {
    this.body.setVelocityY(computeJumpVelocity(this.gravityDir, strength));
    this.jumpCutDone = true;
  }

  /** Extension hook for extra air jumps. */
  protected tryAirJump(): boolean {
    return false;
  }

  springBounce(): void {
    this.body.setVelocityY(computeJumpVelocity(this.gravityDir, TUNING.springVelocity));
    // Never cut a spring launch if the player isn't holding jump when bouncing.
    this.jumpCutDone = true;
  }

  /** Take a hit. Returns false when still invulnerable (nothing happened). */
  hurt(fromX: number, time: number): boolean {
    if (this.dead || this.isInvulnerable(time)) return false;

    this.invulnUntil = time + TUNING.invulnMs;
    this.hurtUntil = time + HURT_ANIM_MS;
    const away = this.x < fromX ? -1 : 1;
    this.body.setVelocity(
      away * TUNING.knockbackX,
      computeJumpVelocity(this.gravityDir, TUNING.knockbackY),
    );
    this.playStateAnim('hurt', true);

    this.setTint(0xff8a8a);
    this.scene.time.delayedCall(150, () => {
      if (this.active) this.clearTint();
    });
    return true;
  }

  /** Death animation. The scene decides when to restart. */
  kill(): void {
    if (this.dead) return;
    this.dead = true;
    this.body.checkCollision.none = true;
    this.body.setVelocity(0, computeJumpVelocity(this.gravityDir, 260));
    this.body.setAllowGravity(true);
    this.playStateAnim('death', true);
    this.setTint(0xff6b6b);
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      y: this.y - this.gravityDir * 48,
      duration: 550,
      delay: 120,
    });
  }
}
