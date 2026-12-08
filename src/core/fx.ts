import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { ANIM_KEYS, ATLAS_KEYS, VARIANT_TINTS } from '@/content/assetManifest';
import { bus } from '@/core/EventBus';

/**
 * Campaign visual effects manager (H5b).
 *
 * Subscribes to EventBus gameplay events inside GameScene (or HudScene) and
 * cleans up all listeners on scene shutdown.
 */
export class CampaignFx {
  private unsubs: Array<() => void> = [];

  constructor(private scene: Phaser.Scene) {
    this.unsubs.push(
      bus.on('gravity:switched', ({ x, y, direction }) => this.playGravitySwitch(x, y, direction)),
      bus.on('rescue:completed', ({ x, y, points }) => {
        this.playRescue(x, y);
        this.floatScore(x, y - 24, `+${points}`, '#7ef2d0');
      }),
      bus.on('enemy:defeated', ({ x, y, points }) => {
        this.floatScore(x, y - 16, `+${points}`, '#ffd166');
      }),
      bus.on('boss:defeated', ({ x, y, points }) => {
        this.playGravitySwitch(x, y - 60, -1);
        this.floatScore(x, y - 80, `+${points}`, '#ffd166');
      }),
    );

    scene.events.once('shutdown', () => this.destroy());
  }

  private playGravitySwitch(x: number, y: number, direction: 1 | -1): void {
    if (this.scene.textures.exists(ATLAS_KEYS.fx)) {
      const fx = this.scene.add
        .sprite(x, y, ATLAS_KEYS.fx, 'gravity-0')
        .setDepth(DEPTH.effects)
        .setScale(1.6)
        .setTint(VARIANT_TINTS.gravityHeroGlow);
      fx.play(ANIM_KEYS.fx.gravity);
      fx.once('animationcomplete', () => fx.destroy());
    }

    const aura = this.scene.add
      .circle(x, y, 22, VARIANT_TINTS.gravityHeroGlow, 0.35)
      .setDepth(DEPTH.effects);
    this.scene.tweens.add({
      targets: aura,
      scale: 2.4,
      alpha: 0,
      duration: 280,
      onComplete: () => aura.destroy(),
    });

    this.scene.cameras.main.flash(140, direction < 0 ? 140 : 80, 40, 210, false);
  }

  private playRescue(x: number, y: number): void {
    if (this.scene.textures.exists(ATLAS_KEYS.fx)) {
      const fx = this.scene.add
        .sprite(x, y - 16, ATLAS_KEYS.fx, 'rescue-0')
        .setDepth(DEPTH.effects)
        .setScale(1.3);
      fx.play(ANIM_KEYS.fx.rescue);
      fx.once('animationcomplete', () => fx.destroy());
    }
  }

  private floatScore(x: number, y: number, text: string, color: string): void {
    const label = this.scene.add
      .text(x, y, text, {
        fontFamily: GAME.MONO,
        fontSize: '15px',
        fontStyle: 'bold',
        color,
        stroke: '#0b1220',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.effects);

    this.scene.tweens.add({
      targets: label,
      y: y - 28,
      alpha: 0,
      duration: 750,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  destroy(): void {
    this.unsubs.forEach((off) => off());
    this.unsubs = [];
  }
}
