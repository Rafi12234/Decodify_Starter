import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { ANIM_KEYS, ATLAS_KEYS, CIVILIAN_FRAMES } from '@/content/assetManifest';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export interface CaptiveOptions {
  id: string;
  name: string;
  lines?: string[];
  texture?: string;
  frame?: string | number;
  /** True when this captive is Keeper (plays Keeper celebration if bound). */
  isKeeper?: boolean;
}

/**
 * A caged captive (civilian or Keeper) that the player rescues by pressing E
 * while overlapping.
 *
 * Uses existing starter NPC texture until N7 binds HYDROGEN's processed
 * civilian/Keeper/cage art from the asset manifest.
 */
export class Captive extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly captiveId: string;
  readonly captiveName: string;
  readonly isKeeper: boolean;
  readonly lines: string[];

  private rescued = false;
  private cageGraphics: Phaser.GameObjects.Graphics;
  private cageSprite?: Phaser.GameObjects.Sprite;
  private nameLabel: Phaser.GameObjects.Text;
  private promptLabel: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number, options: CaptiveOptions) {
    super(scene, x, y, options.texture ?? TEX.npc, options.frame);
    this.captiveId = options.id;
    this.captiveName = options.name;
    this.isKeeper = Boolean(options.isKeeper);
    this.lines = options.lines ?? [];

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.npcs);

    // Generous interaction zone so pressing E near the cage always feels responsive.
    this.body.setSize(48, 44);
    this.body.setOffset(
      (this.width - 48) / 2,
      (this.height - 44) / 2,
    );

    // Simple cage bars drawn over the captive (replaced if N7 attaches cageSprite).
    this.cageGraphics = scene.add.graphics().setDepth(DEPTH.npcs + 1);
    this.drawCageBars();

    this.nameLabel = scene.add
      .text(x, y + 22, this.captiveName, {
        fontFamily: GAME.FONT,
        fontSize: '11px',
        color: '#ffe8a3',
        stroke: '#0d1117',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.npcs + 2);

    this.promptLabel = scene.add
      .text(x, y - 28, '[E] Rescue', {
        fontFamily: GAME.FONT,
        fontSize: '11px',
        color: '#ffffff',
        backgroundColor: '#1e293b',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.npcs + 3)
      .setVisible(false);

    this.once('destroy', () => {
      this.cageGraphics.destroy();
      this.cageSprite?.destroy();
      this.nameLabel.destroy();
      this.promptLabel.destroy();
    });

    // N7: Bind processed Keeper / civilian & cage sprites from assetManifest.
    if (this.isKeeper && scene.textures.exists(ATLAS_KEYS.keeper)) {
      this.setVisuals(ATLAS_KEYS.keeper, 'idle-0', ATLAS_KEYS.cage, 'closed-0');
      if (scene.anims.exists(ANIM_KEYS.keeper.idle)) {
        this.play(ANIM_KEYS.keeper.idle, true);
      }
    } else if (scene.textures.exists(ATLAS_KEYS.civilians)) {
      const frames = CIVILIAN_FRAMES[this.captiveId];
      const frame = frames?.[0] ?? 'mira-0';
      this.setVisuals(ATLAS_KEYS.civilians, frame, ATLAS_KEYS.cage, 'closed-0');
    } else if (scene.textures.exists(ATLAS_KEYS.cage)) {
      this.setVisuals(this.texture.key, undefined, ATLAS_KEYS.cage, 'closed-0');
    }
  }

  private drawCageBars(): void {
    this.cageGraphics.clear();
    const w = 34;
    const h = 38;
    const left = this.x - w / 2;
    const top = this.y - h / 2;
    this.cageGraphics.lineStyle(2, 0xcbd5e1, 0.95);
    this.cageGraphics.strokeRect(left, top, w, h);
    for (let i = 1; i <= 3; i++) {
      const bx = left + (w * i) / 4;
      this.cageGraphics.lineBetween(bx, top, bx, top + h);
    }
  }

  /** Hook for N7 to bind normalized atlas/cage sprites once HYDROGEN completes H2d/H3b. */
  setVisuals(
    textureKey: string,
    frame?: string | number,
    cageTextureKey?: string,
    cageFrame?: string | number,
  ): void {
    if (this.scene.textures.exists(textureKey)) {
      this.setTexture(textureKey, frame);
    }
    if (cageTextureKey && this.scene.textures.exists(cageTextureKey)) {
      this.cageGraphics.setVisible(false);
      this.cageSprite?.destroy();
      this.cageSprite = this.scene.add
        .sprite(this.x, this.y, cageTextureKey, cageFrame)
        .setDepth(DEPTH.npcs + 1);
    }
  }

  get isRescued(): boolean {
    return this.rescued;
  }

  canRescue(): boolean {
    return !this.rescued;
  }

  setPromptVisible(visible: boolean): void {
    this.promptLabel.setVisible(visible && !this.rescued);
  }

  /**
   * Open the cage and safely relocate/remove the rescued captive.
   * Returns `true` only once (idempotent).
   */
  rescue(): boolean {
    if (this.rescued) return false;
    this.rescued = true;
    this.promptLabel.setVisible(false);
    this.body.enable = false;

    // Open cage visual
    this.cageGraphics.setVisible(false);
    if (this.cageSprite) {
      if (this.scene.anims.exists(ANIM_KEYS.cage.open)) {
        this.cageSprite.play(ANIM_KEYS.cage.open);
      }
      this.scene.tweens.add({
        targets: this.cageSprite,
        alpha: 0,
        y: this.cageSprite.y - 12,
        duration: 320,
      });
    }

    if (this.isKeeper && this.scene.anims.exists(ANIM_KEYS.keeper.celebrate)) {
      this.play(ANIM_KEYS.keeper.celebrate, true);
    }

    // Celebrate briefly then fade out safely
    this.scene.tweens.add({
      targets: [this, this.nameLabel],
      y: '-=16',
      alpha: 0,
      duration: 550,
      delay: 180,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (this.active) this.destroy();
      },
    });

    return true;
  }
}
