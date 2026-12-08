import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { bus } from '@/core/EventBus';
import type { Damageable } from '@/systems/CombatSystem';

export interface EnemyAnimBinding {
  texture: string;
  defaultFrame?: string | number;
  scale?: number;
  tint?: number;
  body?: { width: number; height: number; offsetX: number; offsetY: number };
  anims?: {
    idle?: string;
    walk?: string;
    attack?: string;
    hurt?: string;
    defeat?: string;
  };
}

/**
 * Base class for all campaign enemies.
 *
 * Implements `Damageable` so sword melee, energy blaster, and stomp attacks
 * all go through one typed damage/HP/defeat pipeline.
 */
export abstract class Enemy extends Phaser.Physics.Arcade.Sprite implements Damageable {
  declare body: Phaser.Physics.Arcade.Body;

  alive = true;
  enemyType = 'enemy.walker';
  hp = 50;
  maxHp = 50;
  points = 50;
  speed = 60;
  stompable = true;
  isElite = false;
  dropsCrystal = false;

  protected hurtUntil = 0;
  protected animKeys: NonNullable<EnemyAnimBinding['anims']> = {};
  private baseTint?: number;

  onDefeated?: (enemy: Enemy) => void;

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string, frame: string | number = 0) {
    super(scene, x, y, texture, frame);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.enemies);
    this.body.setCollideWorldBounds(false);
  }

  get isAlive(): boolean {
    return this.alive;
  }

  /** Bind processed atlas, animations, body box, and variant tint (used by N7). */
  bindVisuals(binding: EnemyAnimBinding): void {
    if (this.scene.textures.exists(binding.texture)) {
      this.setTexture(binding.texture, binding.defaultFrame);
    }
    if (typeof binding.scale === 'number') {
      this.setScale(binding.scale);
    }
    if (typeof binding.tint === 'number') {
      this.baseTint = binding.tint;
      this.setTint(binding.tint);
    }
    if (binding.body) {
      this.body.setSize(binding.body.width, binding.body.height);
      this.body.setOffset(binding.body.offsetX, binding.body.offsetY);
    }
    if (binding.anims) {
      this.animKeys = { ...this.animKeys, ...binding.anims };
      if (this.animKeys.walk && this.scene.anims.exists(this.animKeys.walk)) {
        this.play(this.animKeys.walk, true);
      }
    }
  }

  protected playOptionalAnim(key?: string): void {
    if (key && this.scene.anims.exists(key)) {
      this.play(key, true);
    }
  }

  override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (this.alive) this.tick(time, delta);
  }

  protected abstract tick(time: number, delta: number): void;

  /** Apply weapon or stomp damage. Returns true if damage was applied. */
  takeDamage(amount: number, fromX: number, time: number): boolean {
    if (!this.alive || amount <= 0) return false;

    this.hp = Math.max(0, this.hp - amount);
    this.hurtUntil = time + 180;

    bus.emit('enemy:damaged', {
      type: this.enemyType,
      x: this.x,
      y: this.y,
      hp: this.hp,
      maxHp: this.maxHp,
    });

    if (this.hp <= 0) {
      this.kill();
      return true;
    }

    const push = this.x < fromX ? -1 : 1;
    this.body.setVelocityX(push * 120);
    this.playOptionalAnim(this.animKeys.hurt);
    this.setTint(0xff9999);
    this.scene.time.delayedCall(140, () => {
      if (!this.active) return;
      if (this.baseTint !== undefined) this.setTint(this.baseTint);
      else this.clearTint();
    });

    return true;
  }

  /** Defeat the enemy: play defeat animation/fade, emit event, then destroy. */
  kill(): void {
    if (!this.alive) return;
    this.alive = false;
    this.hp = 0;
    this.body.checkCollision.none = true;
    this.body.setVelocity(0, 0);
    this.body.setAllowGravity(false);

    bus.emit('enemy:defeated', {
      type: this.enemyType,
      x: this.x,
      y: this.y,
      points: this.points,
      isElite: this.isElite,
    });

    this.onDefeated?.(this);
    this.playOptionalAnim(this.animKeys.defeat);

    this.scene.tweens.add({
      targets: this,
      scaleY: this.animKeys.defeat ? this.scaleY : 0.15,
      alpha: 0,
      y: this.y + 10,
      duration: 220,
      onComplete: () => {
        if (this.active) this.destroy();
      },
    });
  }
}
