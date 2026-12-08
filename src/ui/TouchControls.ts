import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { input, type TouchAction } from '@/systems/InputManager';

/**
 * On-screen controls for touch devices (H5b).
 *
 * Talks to InputManager so gameplay code is agnostic to keyboard vs touch.
 * Supports movement, jump, interact (E), blade (J), blast (K), gravity (G),
 * and Keeper tactical hint (H).
 */
export class TouchControls {
  private objects: Phaser.GameObjects.GameObject[] = [];
  private gravityButton?: { circle: Phaser.GameObjects.Arc; label: Phaser.GameObjects.Text };

  constructor(private scene: Phaser.Scene, gravityUnlocked = false) {
    scene.input.addPointer(4);

    // Movement pad (bottom-left)
    this.makeButton(64, GAME.HEIGHT - 68, 34, '◀', 'left');
    this.makeButton(146, GAME.HEIGHT - 68, 34, '▶', 'right');

    // Action cluster (bottom-right)
    this.makeButton(GAME.WIDTH - 70, GAME.HEIGHT - 74, 40, '⤒', 'jump');
    this.makeButton(GAME.WIDTH - 156, GAME.HEIGHT - 56, 28, 'E', 'interact');
    this.makeButton(GAME.WIDTH - 156, GAME.HEIGHT - 122, 28, 'J', 'melee');
    this.makeButton(GAME.WIDTH - 86, GAME.HEIGHT - 154, 28, 'K', 'blast');
    this.makeButton(GAME.WIDTH - 220, GAME.HEIGHT - 88, 24, '?', 'hint');

    this.gravityButton = this.makeButton(GAME.WIDTH - 220, GAME.HEIGHT - 148, 26, 'G', 'gravity');
    this.setGravityVisible(gravityUnlocked);
  }

  setGravityVisible(visible: boolean): void {
    if (!this.gravityButton) return;
    this.gravityButton.circle.setVisible(visible);
    this.gravityButton.label.setVisible(visible);
  }

  private makeButton(
    x: number,
    y: number,
    radius: number,
    glyph: string,
    action: TouchAction,
  ): { circle: Phaser.GameObjects.Arc; label: Phaser.GameObjects.Text } {
    const circle = this.scene.add
      .circle(x, y, radius, 0xffffff, 0.16)
      .setStrokeStyle(2, 0xffffff, 0.38)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: false });

    const label = this.scene.add
      .text(x, y, glyph, {
        fontFamily: GAME.FONT,
        fontSize: `${Math.round(radius * 0.72)}px`,
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    const press = (down: boolean) => {
      input.setTouch(action, down);
      circle.setFillStyle(0xffffff, down ? 0.36 : 0.16);
    };

    circle.on('pointerdown', () => press(true));
    circle.on('pointerup', () => press(false));
    circle.on('pointerout', () => press(false));
    circle.on('pointerupoutside', () => press(false));

    this.objects.push(circle, label);
    return { circle, label };
  }

  destroy(): void {
    const actions: TouchAction[] = [
      'left',
      'right',
      'jump',
      'interact',
      'melee',
      'blast',
      'gravity',
      'hint',
    ];
    for (const action of actions) {
      input.setTouch(action, false);
    }
    this.objects.forEach((object) => object.destroy());
    this.objects = [];
  }
}
