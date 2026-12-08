import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';

/** Security switch (Chapters 3–4): press E in range to activate. */
export class SecuritySwitch extends Phaser.GameObjects.Container {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly switchId: string;
  private activated = false;
  private light: Phaser.GameObjects.Arc;
  private prompt: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, switchId: string) {
    super(scene, x, y);
    this.switchId = switchId;

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.items);

    const panel = scene.add.rectangle(0, 0, 22, 28, 0x334155).setStrokeStyle(2, 0x94a3b8);
    this.light = scene.add.circle(0, -4, 6, 0xef4444);
    this.prompt = scene.add
      .text(0, -24, '[E] Switch', {
        fontFamily: GAME.FONT,
        fontSize: '11px',
        color: '#ffffff',
        backgroundColor: '#1e293b',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setVisible(false);

    this.add([panel, this.light, this.prompt]);
    this.body.setSize(42, 42);
    this.body.setOffset(-21, -21);
  }

  get isActivated(): boolean {
    return this.activated;
  }

  setPromptVisible(visible: boolean): void {
    this.prompt.setVisible(visible && !this.activated);
  }

  activate(): boolean {
    if (this.activated) return false;
    this.activated = true;
    this.light.setFillStyle(0x22c55e);
    this.prompt.setVisible(false);
    return true;
  }
}

export type GateRequirement = 'weapons' | 'switches' | 'rescues';

/** Locked section gate (e.g. Chapter 2 workshop exit requiring both weapons). */
export class LockedGate extends Phaser.GameObjects.Rectangle {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly gateId: string;
  readonly requires: GateRequirement;
  private opened = false;
  private label: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    gateId: string,
    requires: GateRequirement = 'weapons',
    heightTiles = 3,
  ) {
    const h = Math.max(1, heightTiles) * GAME.TILE_SIZE;
    super(scene, x, y, 22, h, 0x475569, 0.95);
    this.gateId = gateId;
    this.requires = requires;

    this.setStrokeStyle(2, 0xf59e0b);
    this.setDepth(DEPTH.platforms);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);

    this.label = scene.add
      .text(x, y - h / 2 - 8, 'LOCKED', {
        fontFamily: GAME.FONT,
        fontSize: '10px',
        color: '#fde68a',
        stroke: '#0d1117',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.platforms + 1);

    this.once('destroy', () => this.label.destroy());
  }

  get isOpened(): boolean {
    return this.opened;
  }

  open(): boolean {
    if (this.opened) return false;
    this.opened = true;
    this.body.enable = false;
    this.label.setVisible(false);

    this.scene.tweens.add({
      targets: this,
      y: this.y - this.height,
      alpha: 0,
      duration: 380,
      ease: 'Cubic.easeInOut',
      onComplete: () => {
        if (this.active) this.destroy();
      },
    });
    return true;
  }
}

/** One-shot zone trigger (Chapter 2 city entry starts the 210s rescue timer). */
export class CityTrigger extends Phaser.GameObjects.Zone {
  declare body: Phaser.Physics.Arcade.StaticBody;
  private triggered = false;

  constructor(scene: Phaser.Scene, x: number, y: number, heightTiles = 4) {
    super(scene, x, y, GAME.TILE_SIZE, Math.max(1, heightTiles) * GAME.TILE_SIZE);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
  }

  trigger(): boolean {
    if (this.triggered) return false;
    this.triggered = true;
    this.body.enable = false;
    return true;
  }
}

/** Chapter 4 final Gravity Core — neutralized with E after Lord Vortex is defeated. */
export class ReactorCore extends Phaser.GameObjects.Container {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private neutralized = false;
  private unlocked = false;
  private orb: Phaser.GameObjects.Arc;
  private prompt: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.items);

    const ring = scene.add.circle(0, 0, 22, 0x3b0764, 0.7).setStrokeStyle(3, 0xa855f7);
    this.orb = scene.add.circle(0, 0, 12, 0xe879f9, 0.95);
    this.prompt = scene.add
      .text(0, -30, '[E] Neutralize Core', {
        fontFamily: GAME.FONT,
        fontSize: '11px',
        color: '#ffffff',
        backgroundColor: '#581c87',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setVisible(false);

    this.add([ring, this.orb, this.prompt]);
    this.body.setSize(52, 52);
    this.body.setOffset(-26, -26);

    scene.tweens.add({
      targets: this.orb,
      scale: 1.18,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  setUnlocked(unlocked: boolean): void {
    this.unlocked = unlocked;
  }

  get isNeutralized(): boolean {
    return this.neutralized;
  }

  setPromptVisible(visible: boolean): void {
    this.prompt.setVisible(visible && this.unlocked && !this.neutralized);
  }

  neutralize(): boolean {
    if (!this.unlocked || this.neutralized) return false;
    this.neutralized = true;
    this.prompt.setVisible(false);
    this.orb.setFillStyle(0x38bdf8, 0.8);
    this.scene.tweens.add({
      targets: this,
      alpha: 0.35,
      scale: 0.75,
      duration: 400,
    });
    return true;
  }
}

/** Optional visual gravity tutorial/puzzle zone marker. */
export class GravityZone extends Phaser.GameObjects.Rectangle {
  constructor(scene: Phaser.Scene, x: number, y: number, widthTiles = 4, heightTiles = 4) {
    super(
      scene,
      x,
      y,
      Math.max(1, widthTiles) * GAME.TILE_SIZE,
      Math.max(1, heightTiles) * GAME.TILE_SIZE,
      0xa855f7,
      0.1,
    );
    this.setStrokeStyle(1.5, 0xc084fc, 0.35);
    this.setDepth(DEPTH.background + 20);
    scene.add.existing(this);
  }
}
