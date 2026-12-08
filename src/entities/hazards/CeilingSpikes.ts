import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Inverted ceiling spikes for gravity-flipped corridors (Levels 3–4).
 * Separate hitbox positioned on the upper half of the tile.
 */
export class CeilingSpikes extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.spike);
    this.setFlipY(true);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.hazards);

    // Sharp tips point downward from the ceiling (upper half of tile).
    this.body.setSize(28, 15);
    this.body.setOffset(2, 2);
    scene.groups.hazards.add(this);
  }
}
