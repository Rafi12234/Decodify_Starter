import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { BG_KEYS } from '@/content/assetManifest';
import { createBackground } from '@/core/background';
import type { LevelDef, Theme } from '@/types';

/**
 * Campaign static background layer (H3a).
 *
 * Uses the preloaded chapter PNG (`bg-lvl1`..`bg-lvl4`), cover-fit to the
 * 960x540 viewport and pinned to the camera (`scrollFactor(0)`). Falls back to
 * the starter procedural `createBackground` for non-campaign/test levels.
 */
export function createBackgroundLayer(
  scene: Phaser.Scene,
  level: Pick<LevelDef, 'id' | 'background'>,
  theme: Theme,
  worldWidthPx: number,
): void {
  const mappedKey = BG_KEYS[level.id as keyof typeof BG_KEYS];
  const textureKey = level.background ?? mappedKey;

  if (textureKey && scene.textures.exists(textureKey)) {
    scene.cameras.main.setBackgroundColor(0x070b14);
    const img = scene.add
      .image(GAME.WIDTH / 2, GAME.HEIGHT / 2, textureKey)
      .setScrollFactor(0)
      .setDepth(DEPTH.background);

    const scale = Math.max(GAME.WIDTH / img.width, GAME.HEIGHT / img.height);
    img.setScale(scale);

    // Subtle dark scrim so characters, hazards, and HUD remain crisp.
    scene.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x070b14, 0.24)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.background + 1);
    return;
  }

  createBackground(scene, theme, worldWidthPx);
}
