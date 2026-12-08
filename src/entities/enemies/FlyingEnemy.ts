import { ANIM_KEYS, CHARACTER_MANIFEST, VARIANT_TINTS } from '@/content/assetManifest';
import { TEX } from '@/core/textures';
import { ENTITY_TYPES } from '@/data/entityIds';
import { Enemy } from '@/entities/Enemy';
import type { EnemyArchetypeConfig } from '@/entities/enemies/enemyConfigs';
import type { EnemySpawnOverrides } from '@/entities/enemies/GroundEnemy';
import type { GameScene } from '@/scenes/GameScene';

export interface FlyingEnemyOverrides extends EnemySpawnOverrides {
  rangeX?: number;
}

/**
 * Aerial enemy (Flying Eye, Bat, Elite Eye, Wizard).
 * Gravity disabled; patrols horizontally around its spawn anchor with a
 * readable vertical hover wave and accelerates toward the player when in range.
 */
export class FlyingEnemy extends Enemy {
  private readonly anchorX: number;
  private readonly anchorY: number;
  private readonly patrolRadius: number;
  private readonly aggroRange: number;
  private dir: 1 | -1 = -1;
  private phase = 0;

  constructor(
    scene: GameScene,
    x: number,
    y: number,
    config: EnemyArchetypeConfig,
    overrides: FlyingEnemyOverrides = {},
  ) {
    super(scene, x, y, TEX.walker, 0);
    this.anchorX = x;
    this.anchorY = y;
    this.patrolRadius = (overrides.rangeX ?? 4) * 32;
    this.aggroRange = config.aggroRange ?? 200;

    this.enemyType = config.type;
    this.maxHp = overrides.hp ?? config.hp;
    this.hp = this.maxHp;
    this.speed = overrides.speed ?? config.speed;
    this.points = config.points;
    this.stompable = config.stompable;
    this.isElite = config.isElite;
    this.dropsCrystal = Boolean(overrides.dropsCrystal);

    this.setTint(config.fallbackTint);
    scene.groups.enemies.add(this);

    // Disable gravity *after* adding to group so group defaults don't override it.
    this.body.setAllowGravity(false);
    this.body.setSize(24, 22);
    this.body.setOffset(4, 5);

    // N7: Bind processed flying-eye atlas & variant tints from assetManifest.
    const manifest = CHARACTER_MANIFEST.flyingEye;
    if (scene.textures.exists(manifest.atlasKey)) {
      const variantTint =
        config.type === ENTITY_TYPES.enemyEliteEye
          ? VARIANT_TINTS.eliteEye
          : config.type === ENTITY_TYPES.enemyBat
            ? VARIANT_TINTS.enhancedEye
            : config.type === ENTITY_TYPES.enemyWizard
              ? 0xf59e0b
              : undefined;
      this.clearTint();
      this.bindVisuals({
        texture: manifest.atlasKey,
        defaultFrame: 'hover-0',
        scale: manifest.displayScale,
        tint: variantTint,
        body: manifest.body,
        anims: {
          idle: ANIM_KEYS.flyingEye.hover,
          walk: ANIM_KEYS.flyingEye.hover,
          attack: ANIM_KEYS.flyingEye.beam,
          hurt: ANIM_KEYS.flyingEye.hurt,
          defeat: ANIM_KEYS.flyingEye.defeated,
        },
      });
    }
  }

  protected tick(time: number, delta: number): void {
    if (time < this.hurtUntil) return;

    this.phase += delta * 0.004;
    const scene = this.scene as GameScene;

    if (this.body.blocked.left || this.x <= this.anchorX - this.patrolRadius) {
      this.dir = 1;
    } else if (this.body.blocked.right || this.x >= this.anchorX + this.patrolRadius) {
      this.dir = -1;
    }

    let vx = this.dir * this.speed;
    let vy = Math.cos(this.phase) * 42 + (this.anchorY - this.y) * 0.5;

    if (scene.player && !scene.player.dead) {
      const dx = scene.player.x - this.x;
      const dy = scene.player.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= this.aggroRange && dist > 8) {
        const chaseSpeed = this.speed * 1.15;
        vx = (dx / dist) * chaseSpeed;
        vy = (dy / dist) * chaseSpeed * 0.65;
        this.dir = dx >= 0 ? 1 : -1;
        this.playOptionalAnim(this.animKeys.attack);
      } else if (this.animKeys.walk) {
        this.playOptionalAnim(this.animKeys.walk);
      }
    }

    this.body.setVelocity(vx, vy);
    this.setFlipX(this.dir > 0);
  }
}
