import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { ANIM_KEYS, CHARACTER_MANIFEST } from '@/content/assetManifest';
import { bus } from '@/core/EventBus';
import {
  BOSS_CONFIG,
  BossStateMachine,
  type BossAttackKind,
} from '@/entities/boss/BossStateMachine';
import type { GameScene } from '@/scenes/GameScene';
import type { Damageable } from '@/systems/CombatSystem';

export interface BossOptions {
  hp?: number;
  arenaLeft?: number;
  arenaRight?: number;
  arenaTop?: number;
  arenaBottom?: number;
}

export interface BossVisualBinding {
  texture: string;
  defaultFrame?: string | number;
  scale?: number;
  anims?: {
    idle?: string;
    walk?: string;
    telegraph?: string;
    slam?: string;
    beam?: string;
    hurt?: string;
    defeat?: string;
  };
}

/**
 * Lord Vortex — Gravity Titan (Chapter 4 final boss).
 *
 * ~4.5x hero height silhouette, 3 HP phases (100–66%, 66–33%, 33–0%),
 * telegraphed floor/mid/ceiling hazard lanes, exposed glowing chest core
 * during recovery windows. Visual binding hook ready for HYDROGEN H2c.
 */
export class LordVortex extends Phaser.GameObjects.Container implements Damageable {
  declare body: Phaser.Physics.Arcade.Body;

  readonly fsm: BossStateMachine;
  readonly bossName = BOSS_CONFIG.name;
  readonly points = BOSS_CONFIG.points;

  private readonly gameScene: GameScene;
  private readonly arenaLeft: number;
  private readonly arenaRight: number;
  private readonly arenaTop: number;
  private readonly arenaBottom: number;

  private sprite?: Phaser.GameObjects.Sprite;
  private fallbackBody: Phaser.GameObjects.Rectangle;
  private chestCore: Phaser.GameObjects.Arc;
  private hazardRect: Phaser.GameObjects.Rectangle;
  private hazardBody: Phaser.Physics.Arcade.StaticBody;
  private warnRect: Phaser.GameObjects.Rectangle;
  private animsMap: NonNullable<BossVisualBinding['anims']> = {};

  onDefeated?: () => void;

  constructor(scene: GameScene, x: number, y: number, options: BossOptions = {}) {
    // Anchor the giant Titan (~150px tall body) so its feet stand cleanly on the floor tile.
    const floorY = y + GAME.TILE_SIZE / 2;
    super(scene, x, floorY - 76);
    this.gameScene = scene;
    this.fsm = new BossStateMachine(options.hp ?? BOSS_CONFIG.maxHp);

    this.arenaLeft = options.arenaLeft ?? x - 14 * GAME.TILE_SIZE;
    this.arenaRight = options.arenaRight ?? x + 4 * GAME.TILE_SIZE;
    this.arenaTop = options.arenaTop ?? Math.max(2 * GAME.TILE_SIZE, floorY - 14 * GAME.TILE_SIZE);
    this.arenaBottom = options.arenaBottom ?? floorY;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.enemies + 2);

    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    // Torso/chest weak-point hitbox (smaller than full giant silhouette).
    this.body.setSize(76, 128);
    this.body.setOffset(-38, -64);

    // Giant Gravity Titan fallback silhouette (~144px tall = 4.5x 32px hero).
    this.fallbackBody = scene.add
      .rectangle(0, 0, 96, 144, 0x3b0764, 0.95)
      .setStrokeStyle(3, 0xa855f7);
    this.chestCore = scene.add
      .circle(0, -10, 18, 0x38bdf8, 0.45)
      .setStrokeStyle(2, 0xe0f2fe);
    this.add([this.fallbackBody, this.chestCore]);

    // Reusable warning & active hazard lane rectangles.
    const arenaWidth = Math.max(240, this.arenaRight - this.arenaLeft);
    const arenaCenterX = (this.arenaLeft + this.arenaRight) / 2;

    this.warnRect = scene.add
      .rectangle(arenaCenterX, this.arenaBottom - 16, arenaWidth, 36, 0xfacc15, 0.25)
      .setStrokeStyle(2, 0xfef08a, 0.8)
      .setDepth(DEPTH.hazards - 1)
      .setVisible(false);

    this.hazardRect = scene.add
      .rectangle(arenaCenterX, this.arenaBottom - 16, arenaWidth, 36, 0xa855f7, 0.8)
      .setStrokeStyle(2, 0xf3e8ff, 0.95)
      .setDepth(DEPTH.hazards)
      .setVisible(false);
    scene.physics.add.existing(this.hazardRect, true);
    this.hazardBody = this.hazardRect.body as Phaser.Physics.Arcade.StaticBody;
    this.hazardBody.enable = false;
    scene.groups.hazards.add(this.hazardRect);

    this.once('destroy', () => {
      this.warnRect.destroy();
      this.hazardRect.destroy();
    });

    // N9 visual binding: apply processed Gravity Titan boss atlas when preloaded (H2c/H3b).
    const bossSpec = CHARACTER_MANIFEST.boss;
    if (scene.textures.exists(bossSpec.atlasKey)) {
      this.bindVisuals({
        texture: bossSpec.atlasKey,
        defaultFrame: 'idle-0',
        scale: bossSpec.displayScale,
        anims: {
          idle: ANIM_KEYS.boss.idle,
          walk: ANIM_KEYS.boss.walk,
          telegraph: ANIM_KEYS.boss.windup,
          slam: ANIM_KEYS.boss.slam,
          beam: ANIM_KEYS.boss.beam,
          hurt: ANIM_KEYS.boss.hurt,
          defeat: ANIM_KEYS.boss.defeated,
        },
      });
    }
  }

  get isAlive(): boolean {
    return this.fsm.isAlive;
  }

  /** Bind processed boss atlas & animations (called once HYDROGEN H2c/H3b finishes). */
  bindVisuals(binding: BossVisualBinding): void {
    if (!this.scene.textures.exists(binding.texture)) return;
    this.fallbackBody.setVisible(false);
    this.sprite?.destroy();
    this.sprite = this.scene.add.sprite(0, 0, binding.texture, binding.defaultFrame);
    if (typeof binding.scale === 'number') this.sprite.setScale(binding.scale);
    this.addAt(this.sprite, 0);
    this.animsMap = { ...this.animsMap, ...binding.anims };
    this.playBossAnim(this.animsMap.idle);
  }

  private playBossAnim(key?: string): void {
    if (this.sprite && key && this.scene.anims.exists(key)) {
      this.sprite.play(key, true);
    }
  }

  /** Called every frame by GameScene while the boss is active. */
  tick(deltaMs: number): void {
    if (!this.active || !this.fsm.isAlive) return;

    // Trigger fight start when player enters arena range.
    if (this.fsm.state === 'idle') {
      const player = this.gameScene.player;
      if (player && player.x >= this.arenaLeft - 32) {
        if (this.fsm.startFight()) {
          this.gameScene.mission?.pauseTimer();
          bus.emit('boss:started', {
            name: this.bossName,
            hp: this.fsm.hp,
            maxHp: this.fsm.maxHp,
            phase: this.fsm.phase,
          });
          bus.emit('toast', { text: 'Lord Vortex awakens! Strike the glowing core during recovery!' });
        }
      }
      return;
    }

    const step = this.fsm.tick(deltaMs);
    if (!step.stateChanged) return;

    this.updateLanePosition(step.lane);

    if (step.state === 'telegraph') {
      this.setHazardActive(false);
      this.warnRect.setVisible(true);
      this.chestCore.setFillStyle(0x475569, 0.35);
      this.playBossAnim(this.animsMap.telegraph);
      bus.emit('boss:attack', {
        attack: step.attack,
        phase: step.phase,
        warning: this.fsm.warningText(),
      });
    } else if (step.state === 'attack') {
      this.warnRect.setVisible(false);
      this.setHazardActive(true);
      this.playAttackAnim(step.attack);
      this.gameScene.cameras.main.shake(120, 0.006);
    } else if (step.state === 'recover') {
      this.warnRect.setVisible(false);
      this.setHazardActive(false);
      this.chestCore.setFillStyle(0x38bdf8, 0.95);
      this.playBossAnim(this.animsMap.idle);
      bus.emit('boss:hp', {
        name: this.bossName,
        hp: this.fsm.hp,
        maxHp: this.fsm.maxHp,
        phase: this.fsm.phase,
        vulnerable: true,
      });
    }
  }

  private playAttackAnim(attack: BossAttackKind): void {
    if (attack === 'slam') this.playBossAnim(this.animsMap.slam);
    else this.playBossAnim(this.animsMap.beam);
  }

  private updateLanePosition(lane: 'floor' | 'mid' | 'ceiling'): void {
    const laneY =
      lane === 'floor'
        ? this.arenaBottom - 18
        : lane === 'ceiling'
          ? this.arenaTop + 18
          : (this.arenaTop + this.arenaBottom) / 2;

    this.warnRect.setY(laneY);
    this.hazardRect.setY(laneY);
    this.hazardBody.updateFromGameObject();
  }

  private setHazardActive(active: boolean): void {
    this.hazardRect.setVisible(active);
    this.hazardBody.enable = active;
  }

  takeDamage(amount: number, _fromX: number, _time: number): boolean {
    const res = this.fsm.applyDamage(amount);
    if (!res.applied) return false;

    this.playBossAnim(this.animsMap.hurt);
    this.chestCore.setFillStyle(0xffffff, 1);
    this.scene.time.delayedCall(120, () => {
      if (this.active && this.fsm.isVulnerable) {
        this.chestCore.setFillStyle(0x38bdf8, 0.95);
      }
    });

    bus.emit('boss:hp', {
      name: this.bossName,
      hp: res.hp,
      maxHp: this.fsm.maxHp,
      phase: res.phase,
      vulnerable: this.fsm.isVulnerable,
    });

    if (res.phaseChanged && !res.defeated) {
      bus.emit('toast', { text: `Lord Vortex enters Phase ${res.phase}!` });
      this.gameScene.cameras.main.shake(180, 0.008);
    }

    if (res.defeated) {
      this.handleDefeat();
    }

    return true;
  }

  private handleDefeat(): void {
    this.warnRect.setVisible(false);
    this.setHazardActive(false);
    this.body.enable = false;
    this.playBossAnim(this.animsMap.defeat);

    bus.emit('boss:defeated', {
      name: this.bossName,
      x: this.x,
      y: this.y,
      points: this.points,
    });

    this.onDefeated?.();

    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scale: 0.85,
      duration: 800,
      onComplete: () => {
        if (this.active) this.destroy();
      },
    });
  }
}
