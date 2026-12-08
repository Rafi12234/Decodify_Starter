import { ANIM_KEYS, CHARACTER_MANIFEST, VARIANT_TINTS } from '@/content/assetManifest';
import { TEX } from '@/core/textures';
import { ENTITY_TYPES } from '@/data/entityIds';
import { Enemy } from '@/entities/Enemy';
import type { EnemyArchetypeConfig } from '@/entities/enemies/enemyConfigs';
import type { GameScene } from '@/scenes/GameScene';

export interface EnemySpawnOverrides {
  hp?: number;
  speed?: number;
  dropsCrystal?: boolean;
}

/**
 * Ground patrol enemy (Mushroom, Slime, Goblin, Skeleton, Mimic, Elite Skeleton).
 * Turns at walls and ledges; `patrol-lunge` variants accelerate briefly when
 * the player enters horizontal aggro range on the same elevation.
 */
export class GroundEnemy extends Enemy {
  private dir: 1 | -1 = -1;
  private readonly behavior: EnemyArchetypeConfig['behavior'];
  private readonly aggroRange: number;

  constructor(
    scene: GameScene,
    x: number,
    y: number,
    config: EnemyArchetypeConfig,
    overrides: EnemySpawnOverrides = {},
  ) {
    super(scene, x, y, TEX.walker, 0);
    this.enemyType = config.type;
    this.behavior = config.behavior;
    this.aggroRange = config.aggroRange ?? 0;

    this.maxHp = overrides.hp ?? config.hp;
    this.hp = this.maxHp;
    this.speed = overrides.speed ?? config.speed;
    this.points = config.points;
    this.stompable = config.stompable;
    this.isElite = config.isElite;
    this.dropsCrystal = Boolean(overrides.dropsCrystal);

    this.setTint(config.fallbackTint);
    this.body.setSize(24, 26);
    this.body.setOffset(4, 6);

    if (scene.anims.exists('walker-walk')) {
      this.play('walker-walk');
    }
    scene.groups.enemies.add(this);

    // N7: Bind processed monster atlases & animations from assetManifest.
    const useMushroom =
      config.type === ENTITY_TYPES.enemyMushroom || config.type === ENTITY_TYPES.enemySlime;
    const manifest = useMushroom ? CHARACTER_MANIFEST.mushroom : CHARACTER_MANIFEST.goblin;
    const anims = useMushroom ? ANIM_KEYS.mushroom : ANIM_KEYS.goblin;
    if (scene.textures.exists(manifest.atlasKey)) {
      const variantTint =
        config.type === ENTITY_TYPES.enemySlime
          ? 0x4ade80
          : config.type === ENTITY_TYPES.enemyEliteSkeleton
            ? VARIANT_TINTS.eliteGoblin
            : config.type === ENTITY_TYPES.enemySkeleton
              ? 0xe2e8f0
              : config.type === ENTITY_TYPES.enemyMimic
                ? 0xf43f5e
                : undefined;
      this.clearTint();
      this.bindVisuals({
        texture: manifest.atlasKey,
        defaultFrame: 'idle-0',
        scale: manifest.displayScale,
        tint: variantTint,
        body: manifest.body,
        anims: {
          idle: anims.idle,
          walk: anims.walk,
          attack: anims.attack,
          hurt: anims.hurt,
          defeat: anims.defeated,
        },
      });
      // Lift sprite so the normalized 64x64 physics body bottom sits cleanly on the tile floor
      // instead of overlapping into the solid tile below and getting pushed underground.
      const tileFloorY = y + 16;
      const bodyBottomOffset = (manifest.body.offsetY + manifest.body.height) * this.scaleY;
      this.setY(tileFloorY - 1 - bodyBottomOffset + this.displayHeight * this.originY);
      this.body.reset(this.x, this.y);
    }
  }

  protected tick(time: number, _delta: number): void {
    if (time < this.hurtUntil) return;

    if (this.body.blocked.left) this.dir = 1;
    if (this.body.blocked.right) this.dir = -1;

    const scene = this.scene as GameScene;
    const level = scene.level;

    let moveSpeed = this.speed;

    if (this.behavior === 'patrol-lunge' && scene.player && !scene.player.dead) {
      const dx = scene.player.x - this.x;
      const dy = Math.abs(scene.player.y - this.y);
      if (Math.abs(dx) <= this.aggroRange && dy < 56) {
        this.dir = dx >= 0 ? 1 : -1;
        moveSpeed = this.speed * 1.4;
        this.playOptionalAnim(this.animKeys.attack);
      } else if (this.animKeys.walk) {
        this.playOptionalAnim(this.animKeys.walk);
      }
    }

    // Ledge check: don't walk off platforms.
    if (level) {
      const aheadX = this.x + this.dir * (this.body.halfWidth + 4);
      const footY = this.body.bottom + 4;
      if (!level.isSolidAt(aheadX, footY)) {
        this.dir = (this.dir * -1) as 1 | -1;
      }
    }

    this.setVelocityX(this.dir * moveSpeed);
    this.setFlipX(this.dir > 0);
  }
}
