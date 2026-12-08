import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { loadTuningOverrides } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { registerAnimations } from '@/core/animations';
import { keeperHints } from '@/ai/keeperHints';
import { audio } from '@/core/audio';
import { createBackground } from '@/core/background';
import { createGameTextures } from '@/core/textures';
import {
  ANIM_KEYS,
  ATLAS_KEYS,
  BG_KEYS,
  BG_PATHS,
  CHARACTER_MANIFEST,
  PROP_MANIFEST,
} from '@/content/assetManifest';
import { PLAYER_SPEC } from '@/content/player';
import { save } from '@/systems/SaveManager';

/**
 * Boot: build the generated art and restore tuning, then move on.
 * Nothing is drawn here — this scene exists so the rest of the game can assume
 * textures already exist. Animations are registered at the end of preload, so
 * custom spritesheets have loaded by then.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  create(): void {
    loadTuningOverrides();
    createGameTextures(this);
    audio.init();
    keeperHints.init();
    this.scene.start(SCENES.PRELOAD);
  }
}

/**
 * Preload: the place to load external files.
 *
 * The starter has none, so this scene is instant. It is still here because
 * every workshop participant eventually adds a sprite, and this is where it
 * goes. See docs/CHARACTERS.md for the full draw → export → load walkthrough.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PRELOAD);
  }

  preload(): void {
    for (const [levelId, key] of Object.entries(BG_KEYS)) {
      const path = BG_PATHS[levelId as keyof typeof BG_PATHS];
      this.load.image(key, path);
    }

    for (const spec of Object.values(CHARACTER_MANIFEST)) {
      this.load.atlas(spec.atlasKey, spec.imagePath, spec.atlasPath);
    }

    for (const prop of Object.values(PROP_MANIFEST)) {
      this.load.atlas(prop.atlasKey, prop.imagePath, prop.atlasPath);
    }
  }

  create(): void {
    // Animations are registered *after* preload, so a custom hero sheet is
    // guaranteed to exist when the animation frames are resolved.
    registerAnimations(this, PLAYER_SPEC);
    this.scene.start(SCENES.TITLE);
  }
}

export class TitleScene extends Phaser.Scene {
  private resetArmed = false;
  private footer!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.TITLE);
  }

  create(): void {
    const theme = resolveTheme('meadow');
    createBackground(this, theme, GAME.WIDTH);

    const centerX = GAME.WIDTH / 2;

    this.add
      .text(centerX, 150, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '72px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1b2430',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setShadow(0, 6, '#00000055', 12);

    this.add
      .text(centerX, 214, 'Rise of the Last Guardian', {
        fontFamily: GAME.FONT,
        fontSize: '22px',
        color: '#eaf3ff',
      })
      .setOrigin(0.5);

    const hero = this.textures.exists(ATLAS_KEYS.hero)
      ? this.add.sprite(centerX, 300, ATLAS_KEYS.hero, 'run-0').setScale(2.2)
      : this.add.sprite(centerX, 300, PLAYER_SPEC.texture, 0).setScale(3);
    hero.play(this.anims.exists(ANIM_KEYS.hero.run) ? ANIM_KEYS.hero.run : 'player-run');
    this.tweens.add({
      targets: hero,
      y: 286,
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(centerX, 392, 'Press ENTER or tap to play', {
        fontFamily: GAME.FONT,
        fontSize: '24px',
        color: '#ffd166',
      })
      .setOrigin(0.5)
      .setShadow(0, 3, '#00000066', 6);

    this.add
      .text(
        centerX,
        444,
        'A/D move  ·  SPACE jump  ·  E rescue/switch  ·  J blade  ·  K blast  ·  G gravity  ·  H hint  ·  M mute',
        {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          color: '#dbe7ff',
        },
      )
      .setOrigin(0.5);

    this.footer = this.add
      .text(centerX, GAME.HEIGHT - 28, 'Rise of the Last Guardian   ·   R resets saved progress', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#c9d6e8',
      })
      .setOrigin(0.5);

    this.input.keyboard?.on('keydown-ENTER', () => this.play());
    this.input.keyboard?.on('keydown-SPACE', () => this.play());
    this.input.once('pointerdown', () => this.play());
    this.input.keyboard?.on('keydown-R', () => this.resetProgress());
  }

  private play(): void {
    this.scene.start(SCENES.LEVEL_SELECT);
  }

  private resetProgress(): void {
    if (!this.resetArmed) {
      this.resetArmed = true;
      this.footer.setText('Press R again to erase saved progress').setColor('#ffb4b4');
      this.time.delayedCall(2500, () => {
        this.resetArmed = false;
        this.footer.setText('Workshop build 0.1   ·   R resets saved progress').setColor('#c9d6e8');
      });
      return;
    }

    save.reset();
    this.resetArmed = false;
    this.footer.setText('Progress erased.').setColor('#b7f0c8');
  }
}
