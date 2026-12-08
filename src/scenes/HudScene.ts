import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { audio } from '@/core/audio';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { getLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import type { BossPhase, MissionSnapshot } from '@/types';
import { TouchControls } from '@/ui/TouchControls';

/**
 * Heads-up display, running as a parallel scene above GameScene (H5a + H5b).
 *
 * Reads initial mission state from `level:started` / `mission:updated` events
 * and unsubscribes all EventBus listeners on `shutdown`.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private objectiveText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private muteBtn!: Phaser.GameObjects.Text;

  private energyFill!: Phaser.GameObjects.Rectangle;
  private energyText!: Phaser.GameObjects.Text;
  private bladeBadge!: Phaser.GameObjects.Text;
  private blasterBadge!: Phaser.GameObjects.Text;
  private gravityBadge!: Phaser.GameObjects.Text;

  // Boss HUD (H5b)
  private bossContainer!: Phaser.GameObjects.Container;
  private bossNameText!: Phaser.GameObjects.Text;
  private bossHpFill!: Phaser.GameObjects.Rectangle;
  private bossWarnText!: Phaser.GameObjects.Text;

  // Dialogue overlay (H5a)
  private dialogueContainer!: Phaser.GameObjects.Container;
  private dialogueSpeaker!: Phaser.GameObjects.Text;
  private dialogueBody!: Phaser.GameObjects.Text;

  private toast!: Phaser.GameObjects.Text;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';
  private gravityDir: 1 | -1 = 1;
  private gravityUnlocked = false;

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    this.gravityDir = 1;
    this.gravityUnlocked = false;
    const level = getLevel(this.levelId);

    // Top bar background
    this.add
      .rectangle(0, 0, GAME.WIDTH, 54, 0x0b1220, 0.72)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    // Left: coins + score
    this.add.image(24, 20, TEX.coin).setScale(0.85).setScrollFactor(0).setDepth(DEPTH.hud);
    this.coinsText = this.add
      .text(40, 20, '', { fontFamily: GAME.FONT, fontSize: '16px', color: '#ffe9a8' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(88, 20, '', { fontFamily: GAME.MONO, fontSize: '13px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    // Center: chapter title + objective line
    this.add
      .text(GAME.WIDTH / 2, 12, level?.mission?.title ?? level?.name ?? '', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud);

    this.objectiveText = this.add
      .text(GAME.WIDTH / 2, 33, '', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#7ef2d0',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud);

    // Right: timer, lives, mute, pause
    this.timerText = this.add
      .text(GAME.WIDTH - 170, 27, '', {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffd166',
      })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    this.livesText = this.add
      .text(GAME.WIDTH - 92, 27, '', { fontFamily: GAME.FONT, fontSize: '18px', color: '#ff8ba5' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    this.muteBtn = this.add
      .text(GAME.WIDTH - 58, 27, audio.isMuted() ? '🔇' : '🔊', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => audio.toggleMute());

    this.add
      .text(GAME.WIDTH - 24, 27, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    // Second row (energy + weapon/gravity badges)
    this.add
      .rectangle(16, 40, 110, 8, 0x1e293b, 0.9)
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);
    this.energyFill = this.add
      .rectangle(16, 40, 110, 8, 0x38bdf8, 1)
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);
    this.energyText = this.add
      .text(132, 40, 'EN 100', { fontFamily: GAME.MONO, fontSize: '11px', color: '#bae6fd' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.bladeBadge = this.add
      .text(16, 66, 'J BLADE', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#64748b',
        backgroundColor: '#0f172acc',
        padding: { x: 6, y: 3 },
      })
      .setDepth(DEPTH.hud);

    this.blasterBadge = this.add
      .text(86, 66, 'K BLAST', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#64748b',
        backgroundColor: '#0f172acc',
        padding: { x: 6, y: 3 },
      })
      .setDepth(DEPTH.hud);

    this.gravityBadge = this.add
      .text(156, 66, 'G GRAV ↓', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#64748b',
        backgroundColor: '#0f172acc',
        padding: { x: 6, y: 3 },
      })
      .setDepth(DEPTH.hud);

    // Boss health bar (H5b, hidden until boss:started)
    this.createBossBar();

    // Dialogue box (H5a, hidden until dialogue:show)
    this.createDialogueBox();

    // Toast / hint banner
    this.toast = this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT - 74, '', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#ffffff',
        backgroundColor: '#0b1220dd',
        padding: { x: 14, y: 8 },
        align: 'center',
        wordWrap: { width: 640 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    this.refreshStats();

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('level:started', ({ mission }) => {
        if (mission) this.applyMission(mission);
      }),
      bus.on('mission:updated', (snap) => this.applyMission(snap)),
      bus.on('mission:timer', ({ remainingMs, active, expired }) =>
        this.updateTimer(remainingMs, active, expired),
      ),
      bus.on('mission:exit-locked', ({ message }) => this.showToast(message)),
      bus.on('energy:changed', ({ energy, maxEnergy }) => this.updateEnergy(energy, maxEnergy)),
      bus.on('gravity:switched', ({ direction }) => {
        this.gravityDir = direction;
        this.refreshAbilityBadges();
      }),
      bus.on('gravity:unlocked', () => {
        this.gravityUnlocked = true;
        this.refreshAbilityBadges();
        this.touch?.setGravityVisible(true);
      }),
      bus.on('boss:started', ({ name, hp, maxHp, phase }) =>
        this.updateBossBar(name, hp, maxHp, phase, false, true),
      ),
      bus.on('boss:hp', ({ name, hp, maxHp, phase, vulnerable }) =>
        this.updateBossBar(name, hp, maxHp, phase, vulnerable, true),
      ),
      bus.on('boss:attack', ({ warning }) => {
        this.bossWarnText.setText(warning ? `⚠ ${warning}` : '');
      }),
      bus.on('boss:defeated', () => this.bossContainer.setVisible(false)),
      bus.on('dialogue:show', ({ speaker, lines }) => this.showDialogue(speaker, lines)),
      bus.on('dialogue:hide', () => this.dialogueContainer.setVisible(false)),
      bus.on('hint:show', ({ text, source }) =>
        this.showToast(`Keeper (${source === 'ai' ? 'AI' : 'Hint'}): ${text}`),
      ),
      bus.on('toast', ({ text }) => {
        if (text) this.showToast(text);
      }),
      bus.on('audio:mute-changed', ({ muted }) => {
        this.muteBtn.setText(muted ? '🔇' : '🔊');
      }),
    );

    if (level?.hint) {
      this.time.delayedCall(400, () => this.showToast(level.hint ?? ''));
    }

    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      this.touch = new TouchControls(this, this.gravityUnlocked);
    }

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (this.dialogueContainer.visible) {
        this.dialogueContainer.setVisible(false);
        bus.emit('dialogue:hide', {});
      }
    });

    this.events.once('shutdown', () => {
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  private createBossBar(): void {
    const bg = this.add.rectangle(0, 0, 360, 34, 0x0b1220, 0.85).setStrokeStyle(2, 0xa855f7, 0.8);
    this.bossNameText = this.add
      .text(-168, -11, 'LORD VORTEX — PHASE 1', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f3e8ff',
      })
      .setOrigin(0, 0.5);
    const track = this.add.rectangle(-168, 6, 336, 10, 0x1e293b, 1).setOrigin(0, 0.5);
    this.bossHpFill = this.add.rectangle(-168, 6, 336, 10, 0xef4444, 1).setOrigin(0, 0.5);
    this.bossWarnText = this.add
      .text(168, -11, '', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#fde047',
      })
      .setOrigin(1, 0.5);

    this.bossContainer = this.add
      .container(GAME.WIDTH / 2, 76, [bg, this.bossNameText, track, this.bossHpFill, this.bossWarnText])
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setVisible(false);
  }

  private createDialogueBox(): void {
    const bg = this.add
      .rectangle(0, 0, 680, 96, 0x0b1220, 0.92)
      .setStrokeStyle(2, 0x38bdf8, 0.85)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        this.dialogueContainer.setVisible(false);
        bus.emit('dialogue:hide', {});
      });

    this.dialogueSpeaker = this.add
      .text(-320, -34, 'KEEPER', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffd166',
      })
      .setOrigin(0, 0.5);

    this.dialogueBody = this.add
      .text(-320, -14, '', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#f8fafc',
        wordWrap: { width: 640 },
      })
      .setOrigin(0, 0);

    const hint = this.add
      .text(320, 36, 'ENTER / tap to continue', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#94a3b8',
      })
      .setOrigin(1, 0.5);

    this.dialogueContainer = this.add
      .container(GAME.WIDTH / 2, GAME.HEIGHT - 70, [
        bg,
        this.dialogueSpeaker,
        this.dialogueBody,
        hint,
      ])
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay)
      .setVisible(false);
  }

  private showDialogue(speaker: string, lines: string[]): void {
    this.dialogueSpeaker.setText(speaker.toUpperCase());
    this.dialogueBody.setText(lines.join(' '));
    this.dialogueContainer.setVisible(true);
  }

  private updateBossBar(
    name: string,
    hp: number,
    maxHp: number,
    phase: BossPhase,
    vulnerable: boolean,
    visible: boolean,
  ): void {
    const ratio = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
    this.bossNameText.setText(
      `${name.toUpperCase()}  ·  PHASE ${phase}${vulnerable ? '  [CORE EXPOSED]' : ''}`,
    );
    this.bossHpFill.width = 336 * ratio;
    this.bossHpFill.setFillStyle(vulnerable ? 0x22d3ee : 0xef4444, 1);
    this.bossContainer.setVisible(visible);
  }

  private applyMission(snap: MissionSnapshot): void {
    this.objectiveText.setText(snap.objectiveText || (snap.exitUnlocked ? 'Exit unlocked!' : ''));
    this.updateTimer(snap.timerMs, snap.timerActive, snap.timerExpired);

    const hasBlade = snap.weapons.includes('guardian-blade');
    const hasBlaster = snap.weapons.includes('energy-blaster');
    this.bladeBadge.setColor(hasBlade ? '#7ef2d0' : '#475569');
    this.blasterBadge.setColor(hasBlaster ? '#38bdf8' : '#475569');
    this.gravityUnlocked = snap.gravityUnlocked;
    this.refreshAbilityBadges();
    this.touch?.setGravityVisible(this.gravityUnlocked);
  }

  private refreshAbilityBadges(): void {
    this.gravityBadge.setText(`G GRAV ${this.gravityDir > 0 ? '↓' : '↑'}`);
    this.gravityBadge.setColor(
      this.gravityUnlocked ? (this.gravityDir < 0 ? '#d8b4fe' : '#a855f7') : '#475569',
    );
  }

  private updateEnergy(energy: number, maxEnergy: number): void {
    const ratio = maxEnergy > 0 ? Math.max(0, Math.min(1, energy / maxEnergy)) : 0;
    this.energyFill.width = 110 * ratio;
    this.energyText.setText(`EN ${Math.round(energy)}`);
  }

  private updateTimer(remainingMs: number, active: boolean, expired: boolean): void {
    if (remainingMs <= 0 && !active && !expired) {
      this.timerText.setText('');
      return;
    }
    const sec = Math.max(0, Math.ceil(remainingMs / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    this.timerText.setText(`${m}:${s.toString().padStart(2, '0')}`);
    this.timerText.setColor(sec <= 30 ? '#ff6b6b' : active ? '#ffd166' : '#94a3b8');
  }

  private refreshStats(): void {
    this.coinsText.setText(`${gameState.coins}`);
    this.scoreText.setText(`SCORE ${gameState.score}`);
    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, 3 - gameState.lives));
    this.livesText.setText(filled + empty);
  }

  private showToast(text: string): void {
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.time.delayedCall(4200, () => {
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 400 });
        });
      },
    });
  }

  private pauseGame(): void {
    if (this.scene.isPaused(SCENES.GAME)) return;
    this.scene.pause(SCENES.GAME);
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelId });
  }
}
