import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import type { GameScene } from '@/scenes/GameScene';

export interface LaserHazardOptions {
  orientation?: 'horizontal' | 'vertical';
  /** Beam length in tiles (default 4). */
  length?: number;
  /** Active duration in ms (default 1400). */
  onMs?: number;
  /** Inactive duration in ms (default 1400). */
  offMs?: number;
  /** Telegraph warning duration in ms (default 600). */
  warnMs?: number;
}

/**
 * Telegraphed cycling laser beam (Chapters 3–4).
 * Cycles OFF → WARN (thin pulsing warning line) → ON (lethal beam hitbox).
 */
export class LaserHazard extends Phaser.GameObjects.Rectangle {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private phaseTimer?: Phaser.Time.TimerEvent;
  private warnLine: Phaser.GameObjects.Rectangle;

  constructor(scene: GameScene, x: number, y: number, options: LaserHazardOptions = {}) {
    const vertical = options.orientation === 'vertical';
    const lenPx = Math.max(1, options.length ?? 4) * GAME.TILE_SIZE;
    const w = vertical ? 10 : lenPx;
    const h = vertical ? lenPx : 10;

    super(scene, x, y, w, h, 0xef4444, 0.9);
    this.setStrokeStyle(2, 0xfecaca, 0.95);
    this.setDepth(DEPTH.hazards);

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    scene.groups.hazards.add(this);

    this.warnLine = scene.add
      .rectangle(x, y, vertical ? 3 : lenPx, vertical ? lenPx : 3, 0xfacc15, 0.7)
      .setDepth(DEPTH.hazards - 1)
      .setVisible(false);

    const onMs = Math.max(400, options.onMs ?? 1400);
    const offMs = Math.max(400, options.offMs ?? 1400);
    const warnMs = Math.max(300, options.warnMs ?? 600);

    const enterOff = () => {
      if (!this.active) return;
      this.setVisible(false);
      this.warnLine.setVisible(false);
      this.body.enable = false;
      this.phaseTimer = scene.time.delayedCall(offMs, enterWarn);
    };

    const enterWarn = () => {
      if (!this.active) return;
      this.setVisible(false);
      this.warnLine.setVisible(true);
      this.body.enable = false;
      this.phaseTimer = scene.time.delayedCall(warnMs, enterOn);
    };

    const enterOn = () => {
      if (!this.active) return;
      this.setVisible(true);
      this.warnLine.setVisible(false);
      this.body.enable = true;
      this.phaseTimer = scene.time.delayedCall(onMs, enterOff);
    };

    enterOff();

    this.once('destroy', () => {
      this.phaseTimer?.remove(false);
      this.warnLine.destroy();
    });
  }
}
