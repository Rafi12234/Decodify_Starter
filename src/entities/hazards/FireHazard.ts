import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import type { GameScene } from '@/scenes/GameScene';

export interface FireHazardOptions {
  /** Width in tiles (default 1). */
  width?: number;
  /** Optional cycle interval in ms. If 0/omitted, fire stays active continuously. */
  intervalMs?: number;
}

/**
 * Fire floor hazard (Chapter 2 burning city).
 * Supports steady fire or telegraphed cycling flame jets.
 */
export class FireHazard extends Phaser.GameObjects.Rectangle {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private activeFlame = true;
  private cycleTimer?: Phaser.Time.TimerEvent;
  private glow: Phaser.GameObjects.Rectangle;

  constructor(scene: GameScene, x: number, y: number, options: FireHazardOptions = {}) {
    const w = Math.max(1, options.width ?? 1) * GAME.TILE_SIZE - 4;
    const h = 16;
    super(scene, x, y + 8, w, h, 0xf97316, 0.9);
    this.setStrokeStyle(2, 0xfef08a, 0.9);
    this.setDepth(DEPTH.hazards);

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    scene.groups.hazards.add(this);

    this.glow = scene.add
      .rectangle(x, y + 6, w + 6, h + 6, 0xef4444, 0.25)
      .setDepth(DEPTH.hazards - 1);

    const interval = options.intervalMs ?? 0;
    if (interval > 0) {
      let step = 0;
      this.cycleTimer = scene.time.addEvent({
        delay: Math.max(400, interval),
        loop: true,
        callback: () => {
          step = (step + 1) % 3;
          if (step === 0) {
            // Dormant
            this.setFlameActive(false, 0.15);
          } else if (step === 1) {
            // Telegraph warning
            this.setFlameActive(false, 0.45);
          } else {
            // Active flame
            this.setFlameActive(true, 0.95);
          }
        },
      });
    }

    this.once('destroy', () => {
      this.cycleTimer?.remove(false);
      this.glow.destroy();
    });
  }

  private setFlameActive(active: boolean, alpha: number): void {
    this.activeFlame = active;
    this.setAlpha(alpha);
    this.glow.setAlpha(active ? 0.35 : alpha * 0.3);
    if (this.body) this.body.enable = active;
  }

  get isActiveFlame(): boolean {
    return this.activeFlame;
  }
}
