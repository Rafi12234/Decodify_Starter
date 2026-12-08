import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { ENERGY_DEFAULTS } from '@/systems/AbilityManager';
import type { WeaponId } from '@/types';

/** Base collectible with bobbing tween and idempotent `collect()`. */
abstract class BasePickup extends Phaser.GameObjects.Container {
  declare body: Phaser.Physics.Arcade.Body;
  protected collected = false;

  constructor(scene: Phaser.Scene, x: number, y: number, width = 26, height = 26) {
    super(scene, x, y);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.items);

    this.body.setAllowGravity(false);
    this.body.setSize(width, height);
    this.body.setOffset(-width / 2, -height / 2);

    scene.tweens.add({
      targets: this,
      y: y - 5,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  get isCollected(): boolean {
    return this.collected;
  }

  collect(): boolean {
    if (this.collected) return false;
    this.collected = true;
    this.body.enable = false;
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scale: 1.35,
      duration: 180,
      onComplete: () => {
        if (this.active) this.destroy();
      },
    });
    return true;
  }
}

/** Workshop weapon pickup (Chapter 2): Guardian Blade or Energy Blaster. */
export class WeaponPickup extends BasePickup {
  readonly weaponId: WeaponId;

  constructor(scene: Phaser.Scene, x: number, y: number, weaponId: WeaponId) {
    super(scene, x, y, 30, 30);
    this.weaponId = weaponId;

    const isBlade = weaponId === 'guardian-blade';
    const color = isBlade ? 0x38bdf8 : 0xf59e0b;
    const shape = scene.add.rectangle(0, 0, 22, 10, color).setStrokeStyle(2, 0xffffff);
    const label = scene.add
      .text(0, -18, isBlade ? 'BLADE' : 'BLASTER', {
        fontFamily: GAME.FONT,
        fontSize: '10px',
        color: '#ffffff',
        stroke: '#0d1117',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1);

    this.add([shape, label]);
  }
}

/** Energy capsule (+25 energy). Supports optional `respawnMs` for boss arena refills. */
export class EnergyCapsule extends BasePickup {
  readonly amount: number;
  private readonly respawnMs: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    amount: number = ENERGY_DEFAULTS.capsuleAmount,
    respawnMs = 0,
  ) {
    super(scene, x, y, 22, 22);
    this.amount = amount;
    this.respawnMs = respawnMs;

    const core = scene.add.circle(0, 0, 9, 0x22d3ee).setStrokeStyle(2, 0xe0f2fe);
    this.add(core);
  }

  override collect(): boolean {
    if (this.collected) return false;
    if (this.respawnMs <= 0) {
      return super.collect();
    }
    this.collected = true;
    this.body.enable = false;
    this.setVisible(false);
    this.scene.time.delayedCall(this.respawnMs, () => {
      if (!this.active) return;
      this.collected = false;
      this.body.enable = true;
      this.setVisible(true);
    });
    return true;
  }
}

/** Reactor energy fragment (Chapter 3: collect 3). */
export class FragmentPickup extends BasePickup {
  readonly fragmentId: string;

  constructor(scene: Phaser.Scene, x: number, y: number, fragmentId: string) {
    super(scene, x, y, 26, 26);
    this.fragmentId = fragmentId;

    const crystal = scene.add.polygon(0, 0, [0, -12, 10, 0, 0, 12, -10, 0], 0x2dd4bf);
    crystal.setStrokeStyle(2, 0xccfbf1);
    const label = scene.add
      .text(0, -18, 'FRAGMENT', {
        fontFamily: GAME.FONT,
        fontSize: '9px',
        color: '#99f6e4',
        stroke: '#0d1117',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1);
    this.add([crystal, label]);
  }
}

/** Gravity Awakening reactor pickup (Chapter 3): unlocks G gravity flip. */
export class GravityPickup extends BasePickup {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 32, 32);

    const orb = scene.add.circle(0, 0, 13, 0xa855f7, 0.9).setStrokeStyle(2.5, 0xf3e8ff);
    const label = scene.add
      .text(0, -20, 'GRAVITY CORE', {
        fontFamily: GAME.FONT,
        fontSize: '10px',
        color: '#e9d5ff',
        stroke: '#0d1117',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1);
    this.add([orb, label]);
  }
}

/** Gravity Crystal (Chapter 2: dropped by marked elite enemy or placed in map). */
export class CrystalPickup extends BasePickup {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 26, 26);

    const gem = scene.add.polygon(0, 0, [0, -13, 11, -3, 7, 12, -7, 12, -11, -3], 0xc084fc);
    gem.setStrokeStyle(2, 0xffffff);
    const label = scene.add
      .text(0, -18, 'CRYSTAL', {
        fontFamily: GAME.FONT,
        fontSize: '10px',
        color: '#f5d0fe',
        stroke: '#0d1117',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1);
    this.add([gem, label]);
  }
}
