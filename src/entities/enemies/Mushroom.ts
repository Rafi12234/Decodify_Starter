import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

export class Mushroom extends Enemy {
  private dir = -1;
  private readonly minX?: number;
  private readonly maxX?: number;

  constructor(
    scene: GameScene,
    x: number,
    y: number,
    variant = false,
    minX?: number,
    maxX?: number,
  ) {
    super(scene, x, y, 'mushroom-custom', 0);
    scene.groups.enemies.add(this);
    this.body.setSize(25, 28);
    this.body.setOffset(20, 24);
    this.speed = variant ? 82 : 54;
    this.points = 50;
    this.minX = minX;
    this.maxX = maxX;
    if (variant) this.setTint(0xb5e5ad);
    this.play('mushroom-walk');
  }

  protected tick(_time: number, _delta: number): void {
    if (this.body.blocked.left || this.body.touching.left) this.dir = 1;
    if (this.body.blocked.right || this.body.touching.right) this.dir = -1;
    if (this.minX !== undefined && this.x <= this.minX) this.dir = 1;
    if (this.maxX !== undefined && this.x >= this.maxX) this.dir = -1;

    const level = (this.scene as GameScene).level;
    if (
      this.body.blocked.down &&
      level &&
      !level.isSolidAt(this.x + this.dir * (this.body.halfWidth + 6), this.body.bottom + 4)
    ) {
      this.dir *= -1;
    }
    this.setVelocityX(this.dir * this.speed);
    this.setFlipX(this.dir < 0);
  }

  override kill(): void {
    if (!this.alive) return;
    this.alive = false;
    this.body.setVelocity(0, 0);
    this.body.enable = false;
    this.play('mushroom-defeat');
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      delay: 120,
      duration: 260,
      onComplete: () => this.destroy(),
    });
  }
}
