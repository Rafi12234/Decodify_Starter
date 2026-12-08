import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { input } from '@/systems/InputManager';

/**
 * On-screen controls for touch devices.
 *
 * They talk to the same InputManager as the keyboard, so the player code does
 * not know or care which one is in use. Add buttons here for new actions.
 */
export class TouchControls {
  private objects: Phaser.GameObjects.GameObject[] = [];

  constructor(private scene: Phaser.Scene, rescue = false, blast = false, gravity = false) {
    const missing = Math.max(0, 4 - scene.input.manager.pointers.length);
    if (missing) scene.input.addPointer(missing);

    this.makeButton(76, GAME.HEIGHT - 76, 38, '◀', 'left');
    this.makeButton(168, GAME.HEIGHT - 76, 38, '▶', 'right');
    this.makeButton(GAME.WIDTH - 84, GAME.HEIGHT - 92, 46, '⤒', 'jump');
    if (rescue) {
      this.makeButton(GAME.WIDTH - 190, GAME.HEIGHT - 65, 35, 'E', 'interact');
      if (gravity) this.makeButton(GAME.WIDTH - 84, GAME.HEIGHT - 174, 30, 'G', 'gravity');
      else this.makeButton(GAME.WIDTH - 84, GAME.HEIGHT - 174, 27, '↓', 'down');
      this.makeButton(GAME.WIDTH - 190, GAME.HEIGHT - 150, 34, 'J', 'melee');
      if (blast) this.makeButton(GAME.WIDTH - 270, GAME.HEIGHT - 90, 32, 'K', 'blast');
    }
  }

  private makeButton(
    x: number,
    y: number,
    radius: number,
    glyph: string,
    action: 'left' | 'right' | 'jump' | 'interact' | 'down' | 'melee' | 'blast' | 'gravity',
  ): void {
    const circle = this.scene.add
      .circle(x, y, radius, 0xffffff, 0.16)
      .setStrokeStyle(2, 0xffffff, 0.35)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: false });

    const label = this.scene.add
      .text(x, y, glyph, {
        fontFamily: GAME.FONT,
        fontSize: `${Math.round(radius * 0.8)}px`,
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    const press = (down: boolean) => {
      input.setTouch(action, down);
      circle.setFillStyle(0xffffff, down ? 0.34 : 0.16);
    };

    circle.on('pointerdown', () => press(true));
    circle.on('pointerup', () => press(false));
    circle.on('pointerout', () => press(false));
    circle.on('pointerupoutside', () => press(false));

    this.objects.push(circle, label);
  }

  destroy(): void {
    input.setTouch('left', false);
    input.setTouch('right', false);
    input.setTouch('jump', false);
    input.setTouch('interact', false);
    input.setTouch('down', false);
    input.setTouch('melee', false);
    input.setTouch('blast', false);
    input.setTouch('gravity', false);
    input.clearTransient();
    this.objects.forEach((object) => object.destroy());
    this.objects = [];
  }
}
