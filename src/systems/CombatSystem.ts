import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { bus } from '@/core/EventBus';
import type { AbilityManager } from '@/systems/AbilityManager';
import type { Player } from '@/entities/Player';

export const COMBAT_CONFIG = {
  bladeDamage: 60,
  bladeCooldownMs: 400,
  bladeAnticipationMs: 50,
  bladeImpactMs: 150,
  bladeRecoveryMs: 100,
  bladeReachX: 30,
  bladeWidth: 44,
  bladeHeight: 36,

  blasterDamage: 80,
  blasterCost: 10,
  blasterCooldownMs: 600,
  blasterSpeed: 540,
  blasterLifespanMs: 1200,
} as const;

export interface Damageable {
  readonly isAlive: boolean;
  takeDamage(amount: number, fromX: number, time: number): boolean;
}

export type MeleePhase = 'idle' | 'anticipation' | 'impact' | 'recovery';

/**
 * Pure, framework-free combat state & cooldown tracker.
 * Used by `CombatSystem` and directly unit-testable in Node.
 */
export class CombatController {
  private nextMeleeAt = 0;
  private nextBlastAt = 0;
  private meleeStartedAt = -1;
  private hitIds = new Set<unknown>();

  getMeleePhase(time: number): MeleePhase {
    if (this.meleeStartedAt < 0) return 'idle';
    const elapsed = time - this.meleeStartedAt;
    if (elapsed < 0) return 'idle';
    if (elapsed < COMBAT_CONFIG.bladeAnticipationMs) return 'anticipation';
    if (elapsed < COMBAT_CONFIG.bladeAnticipationMs + COMBAT_CONFIG.bladeImpactMs) return 'impact';
    if (
      elapsed <
      COMBAT_CONFIG.bladeAnticipationMs +
        COMBAT_CONFIG.bladeImpactMs +
        COMBAT_CONFIG.bladeRecoveryMs
    ) {
      return 'recovery';
    }
    return 'idle';
  }

  isMeleeActive(time: number): boolean {
    return this.getMeleePhase(time) === 'impact';
  }

  tryStartMelee(abilities: AbilityManager, time: number): boolean {
    if (!abilities.canMelee()) return false;
    if (time < this.nextMeleeAt) return false;
    this.nextMeleeAt = time + COMBAT_CONFIG.bladeCooldownMs;
    this.meleeStartedAt = time;
    this.hitIds.clear();
    return true;
  }

  /** Record a target hit during the current swing. Returns true only once per target per swing. */
  registerMeleeHit(target: unknown, time: number): boolean {
    if (!this.isMeleeActive(time)) return false;
    if (this.hitIds.has(target)) return false;
    this.hitIds.add(target);
    return true;
  }

  tryFireBlast(abilities: AbilityManager, time: number): boolean {
    if (!abilities.canBlast(COMBAT_CONFIG.blasterCost)) return false;
    if (time < this.nextBlastAt) return false;
    if (!abilities.spendEnergy(COMBAT_CONFIG.blasterCost)) return false;
    this.nextBlastAt = time + COMBAT_CONFIG.blasterCooldownMs;
    return true;
  }

  reset(): void {
    this.nextMeleeAt = 0;
    this.nextBlastAt = 0;
    this.meleeStartedAt = -1;
    this.hitIds.clear();
  }
}

export interface BlasterProjectile extends Phaser.GameObjects.Rectangle {
  body: Phaser.Physics.Arcade.Body;
  damage: number;
  expiresAt: number;
}

/**
 * Phaser combat system: manages the Guardian Blade melee hitbox, slash visual
 * arc, and Energy Blaster projectiles.
 */
export class CombatSystem {
  readonly controller = new CombatController();
  readonly projectiles: Phaser.Physics.Arcade.Group;
  readonly meleeZone: Phaser.GameObjects.Zone;
  readonly meleeBody: Phaser.Physics.Arcade.Body;

  private slashFx?: Phaser.GameObjects.Arc;

  constructor(
    private scene: Phaser.Scene,
    private player: Player,
    private abilities: AbilityManager,
  ) {
    this.projectiles = scene.physics.add.group({ allowGravity: false });

    this.meleeZone = scene.add.zone(
      player.x,
      player.y,
      COMBAT_CONFIG.bladeWidth,
      COMBAT_CONFIG.bladeHeight,
    );
    scene.physics.add.existing(this.meleeZone, false);
    this.meleeBody = this.meleeZone.body as Phaser.Physics.Arcade.Body;
    this.meleeBody.setAllowGravity(false);
    this.meleeBody.setImmovable(true);
    this.meleeBody.enable = false;
  }

  /** Attempt a Guardian Blade slash. */
  tryMelee(time: number): boolean {
    if (this.player.dead) return false;
    if (!this.controller.tryStartMelee(this.abilities, time)) return false;

    const totalMs =
      COMBAT_CONFIG.bladeAnticipationMs +
      COMBAT_CONFIG.bladeImpactMs +
      COMBAT_CONFIG.bladeRecoveryMs;
    this.player.triggerActionAnim('attack', totalMs, time);

    bus.emit('weapon:attack', {
      weaponId: 'guardian-blade',
      x: this.player.x,
      y: this.player.y,
      direction: this.player.direction,
    });

    this.spawnSlashVisual();
    return true;
  }

  /** Attempt to fire an Energy Blaster bolt. */
  tryBlast(time: number): boolean {
    if (this.player.dead) return false;
    if (!this.controller.tryFireBlast(this.abilities, time)) return false;

    this.player.triggerActionAnim('attack', 140, time);

    const dir = this.player.direction;
    const spawnX = this.player.x + dir * 20;
    const spawnY = this.player.y - 2 * this.player.gravityDir;

    const bolt = this.scene.add.rectangle(spawnX, spawnY, 18, 6, 0x38bdf8) as BlasterProjectile;
    bolt.setDepth(DEPTH.effects);
    bolt.setStrokeStyle(1.5, 0xe0f2fe);
    this.scene.physics.add.existing(bolt);
    this.projectiles.add(bolt);

    const body = bolt.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setVelocityX(dir * COMBAT_CONFIG.blasterSpeed);
    bolt.damage = COMBAT_CONFIG.blasterDamage;
    bolt.expiresAt = time + COMBAT_CONFIG.blasterLifespanMs;

    bus.emit('weapon:attack', {
      weaponId: 'energy-blaster',
      x: spawnX,
      y: spawnY,
      direction: dir,
    });
    bus.emit('energy:changed', {
      energy: this.abilities.energy,
      maxEnergy: this.abilities.maxEnergy,
    });

    return true;
  }

  /** Update melee hitbox position/active window and expire old projectiles. */
  update(time: number): void {
    const active = !this.player.dead && this.controller.isMeleeActive(time);
    this.meleeBody.enable = active;
    if (active) {
      const mx = this.player.x + this.player.direction * COMBAT_CONFIG.bladeReachX;
      const my = this.player.y;
      this.meleeZone.setPosition(mx, my);
      this.meleeBody.reset(mx, my);
    }

    for (const child of [...this.projectiles.getChildren()]) {
      const bolt = child as BlasterProjectile;
      if (!bolt.active || time >= bolt.expiresAt) {
        bolt.destroy();
      }
    }
  }

  /** Apply melee hit to a Damageable target (deduplicated per swing). */
  applyMeleeHit(target: Damageable, time: number): boolean {
    if (!target.isAlive) return false;
    if (!this.controller.registerMeleeHit(target, time)) return false;
    return target.takeDamage(COMBAT_CONFIG.bladeDamage, this.player.x, time);
  }

  /** Apply blaster projectile hit and destroy the bolt. */
  applyProjectileHit(bolt: BlasterProjectile, target: Damageable, time: number): boolean {
    if (!bolt.active || !target.isAlive) return false;
    const hit = target.takeDamage(bolt.damage, bolt.x, time);
    bolt.destroy();
    return hit;
  }

  private spawnSlashVisual(): void {
    this.slashFx?.destroy();
    const dir = this.player.direction;
    const x = this.player.x + dir * 24;
    const y = this.player.y;
    const arc = this.scene.add
      .arc(x, y, 22, dir > 0 ? -65 : 115, dir > 0 ? 65 : 245, false, 0x7dd3fc, 0.55)
      .setDepth(DEPTH.effects);
    this.slashFx = arc;

    this.scene.tweens.add({
      targets: arc,
      alpha: 0,
      scaleX: 1.25,
      scaleY: 1.15,
      duration: COMBAT_CONFIG.bladeImpactMs + COMBAT_CONFIG.bladeRecoveryMs,
      onComplete: () => {
        if (this.slashFx === arc) this.slashFx = undefined;
        arc.destroy();
      },
    });
  }

  destroy(): void {
    if (this.slashFx?.active) this.slashFx.destroy();
    this.slashFx = undefined;
    if (this.meleeZone?.active) this.meleeZone.destroy();
    // Guard against Phaser already tearing down group children during scene shutdown.
    if (this.projectiles && (this.projectiles as { children?: unknown }).children) {
      this.projectiles.clear(true, true);
    }
    this.controller.reset();
  }
}
