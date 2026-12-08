import Phaser from 'phaser';
import {
  ANIM_KEYS,
  CHARACTER_MANIFEST,
  PROP_MANIFEST,
  type AnimationDef,
} from '@/content/assetManifest';
import { TEX } from '@/core/textures';
import type { PlayerSpec } from '@/content/player';

/**
 * Animation definitions, built from the player spec and the campaign
 * asset manifest so that every processed atlas registers its namespaced keys.
 */
export function registerAnimations(scene: Phaser.Scene, spec: PlayerSpec): void {
  const frames = (indices: number[]) => indices.map((frame) => ({ key: spec.texture, frame }));

  create(scene, 'player-idle', frames(spec.anims.idle), 3, -1);
  create(scene, 'player-run', frames(spec.anims.run), spec.runFrameRate, -1);
  create(scene, 'player-jump', frames(spec.anims.jump), 1, 0);
  create(scene, 'player-fall', frames(spec.anims.fall), 1, 0);
  create(scene, 'player-hurt', frames(spec.anims.hurt), 1, 0);

  create(
    scene,
    'walker-walk',
    [
      { key: TEX.walker, frame: 0 },
      { key: TEX.walker, frame: 1 },
    ],
    6,
    -1,
  );

  for (const charSpec of Object.values(CHARACTER_MANIFEST)) {
    if (!scene.textures.exists(charSpec.atlasKey)) continue;
    for (const anim of Object.values(charSpec.animations)) {
      registerAtlasAnim(scene, anim);
    }
  }

  if (scene.textures.exists(PROP_MANIFEST.cage.atlasKey)) {
    registerAtlasAnim(scene, {
      key: ANIM_KEYS.cage.closed,
      atlasKey: PROP_MANIFEST.cage.atlasKey,
      frames: ['closed-0'],
      frameRate: 1,
      repeat: 0,
    });
    registerAtlasAnim(scene, {
      key: ANIM_KEYS.cage.open,
      atlasKey: PROP_MANIFEST.cage.atlasKey,
      frames: ['open-0', 'open-1', 'open-2'],
      frameRate: 10,
      repeat: 0,
    });
  }

  if (scene.textures.exists(PROP_MANIFEST.fx.atlasKey)) {
    registerAtlasAnim(scene, {
      key: ANIM_KEYS.fx.rescue,
      atlasKey: PROP_MANIFEST.fx.atlasKey,
      frames: ['rescue-0', 'rescue-1', 'rescue-2', 'rescue-3'],
      frameRate: 12,
      repeat: 0,
    });
    registerAtlasAnim(scene, {
      key: ANIM_KEYS.fx.gravity,
      atlasKey: PROP_MANIFEST.fx.atlasKey,
      frames: ['gravity-0', 'gravity-1', 'gravity-2', 'gravity-3'],
      frameRate: 14,
      repeat: 0,
    });
    registerAtlasAnim(scene, {
      key: ANIM_KEYS.fx.blast,
      atlasKey: PROP_MANIFEST.fx.atlasKey,
      frames: ['blast-0', 'blast-1', 'blast-2'],
      frameRate: 14,
      repeat: -1,
    });
  }
}

function registerAtlasAnim(scene: Phaser.Scene, anim: AnimationDef): void {
  const atlasFrames = anim.frames.map((frame) => ({ key: anim.atlasKey, frame }));
  create(scene, anim.key, atlasFrames, anim.frameRate, anim.repeat);
}

function create(
  scene: Phaser.Scene,
  key: string,
  frames: Phaser.Types.Animations.AnimationFrame[],
  frameRate: number,
  repeat: number,
): void {
  if (scene.anims.exists(key)) return;
  scene.anims.create({ key, frames, frameRate, repeat });
}
