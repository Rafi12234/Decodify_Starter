import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import type { GameScene } from '@/scenes/GameScene';

export interface FallingDebrisOptions {
  /** Spawn interval in ms (default 2800). */
  intervalMs?: number;
  /** Telegraph warning before drop in ms (default 650). */
  warnMs?: number;
}

/**
 * Telegraphed falling debris spawner (Chapter 2 burning building).
 * Shows a pulsing warning marker, then drops a physics rock added to hazards.
 * Cleans up all timers and active debris on destroy/shutdown.
 */
export class FallingDebris extends Phaser.GameObjects.Container {
  private spawnTimer?: Phaser.Time.TimerEvent;
  private warnTimer?: Phaser.Time.TimerEvent;
  private activeRocks = new Set<Phaser.GameObjects.Rectangle>();
  private warningMarker: Phaser.GameObjects.Triangle;
  private readonly gameScene: GameScene;

  constructor(scene: GameScene, x: number, y: number, options: FallingDebrisOptions = {}) {
    super(scene, x, y);
    this.gameScene = scene;
    scene.add.existing(this);
    this.setDepth(DEPTH.hazards);

    this.warningMarker = scene.add
      .triangle(0, 0, 0, 14, 10, 0, 20, 14, 0xfacc15, 0.9)
      .setVisible(false);
    this.add(this.warningMarker);

    const intervalMs = Math.max(1200, options.intervalMs ?? 2800);
    const warnMs = Math.max(300, options.warnMs ?? 650);

    this.spawnTimer = scene.time.addEvent({
      delay: intervalMs,
      loop: true,
      callback: () => this.triggerDrop(warnMs),
    });

    this.once('destroy', () => {
      this.spawnTimer?.remove(false);
      this.warnTimer?.remove(false);
      for (const rock of this.activeRocks) {
        if (rock.active) rock.destroy();
      }
      this.activeRocks.clear();
    });
  }

  private triggerDrop(warnMs: number): void {
    if (!this.active) return;
    this.warningMarker.setVisible(true);

    this.warnTimer = this.gameScene.time.delayedCall(warnMs, () => {
      if (!this.active) return;
      this.warningMarker.setVisible(false);
      this.spawnRock();
    });
  }

  private spawnRock(): void {
    const rock = this.gameScene.add.rectangle(this.x, this.y + 8, 20, 20, 0x78716c);
    rock.setStrokeStyle(2, 0xf97316);
    rock.setDepth(DEPTH.hazards);

    this.gameScene.physics.add.existing(rock);
    const body = rock.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(true);
    body.setMaxVelocity(0, 420);

    const groups = this.gameScene.groups as { dynamicHazards?: Phaser.Physics.Arcade.Group };
    groups.dynamicHazards?.add(rock);
    this.activeRocks.add(rock);

    this.gameScene.time.delayedCall(2600, () => {
      this.activeRocks.delete(rock);
      if (rock.active) rock.destroy();
    });
  }
}
