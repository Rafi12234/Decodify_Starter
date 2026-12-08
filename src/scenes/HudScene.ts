import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { sfx } from '@/core/sfx';
import { TEX } from '@/core/textures';
import { getLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { TouchControls } from '@/ui/TouchControls';

/**
 * Heads-up display, running as a parallel scene above the game.
 *
 * It listens to the event bus rather than reaching into GameScene. That keeps
 * the HUD replaceable: delete this file and the game still runs.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';
  private missionText?: Phaser.GameObjects.Text;
  private energyBarFill?: Phaser.GameObjects.Rectangle;
  private energyValueText?: Phaser.GameObjects.Text;
  private bossHud?: Phaser.GameObjects.Container;
  private bossFill?: Phaser.GameObjects.Rectangle;
  private bossText?: Phaser.GameObjects.Text;
  private toastTimer?: Phaser.Time.TimerEvent;

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    const level = getLevel(this.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, 54, 0x0b1220, 0.5)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.add.image(30, 27, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud);

    this.coinsText = this.add
      .text(48, 27, '', { fontFamily: GAME.FONT, fontSize: '18px', color: '#ffe9a8' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(136, 27, '', { fontFamily: GAME.MONO, fontSize: '14px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH / 2, 16, level?.name ?? '', {
        fontFamily: GAME.FONT,
        fontSize: '17px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#00000088', 3);

    this.livesText = this.add
      .text(GAME.WIDTH - 62, 27, '', { fontFamily: GAME.FONT, fontSize: '20px', color: '#ff8ba5' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    // Development-only life grant; not included in production builds.
    if (import.meta.env.DEV) {
      this.add.text(GAME.WIDTH - 139, 27, '+', {
        fontFamily: GAME.FONT,
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#b7f0c8',
        backgroundColor: '#253b34',
        padding: { x: 7, y: 1 },
      })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(DEPTH.hud)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          if (this.scene.isActive(SCENES.GAME) && gameState.lives > 0) gameState.addLife();
        });
    }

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

    const mute = this.add.text(GAME.WIDTH - (import.meta.env.DEV ? 205 : 158), 27, sfx.muted ? 'SFX OFF' : 'SFX ON', {fontFamily: GAME.MONO, fontSize: '12px', color:'#dbe7ff'}).setOrigin(0.5).setDepth(DEPTH.hud).setInteractive({useHandCursor:true});
    const toggleMute = () => mute.setText(sfx.toggle() ? 'SFX OFF' : 'SFX ON');
    mute.on('pointerdown',toggleMute);
    this.input.keyboard?.on('keydown-M',toggleMute);
    this.events.once('shutdown',()=>this.input.keyboard?.off('keydown-M',toggleMute));

    // Keep captions minimal and anchored to the very bottom edge so they never block gameplay.
    this.toast = this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT - 4, '', {
        fontFamily: GAME.FONT,
        fontSize: '12px',
        color: '#f1f5f9',
        backgroundColor: '#0b122099',
        padding: { x: 8, y: 3 },
        align: 'center',
        wordWrap: { width: GAME.WIDTH - 120 },
      })
      .setOrigin(0.5, 1)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    this.missionText=undefined;this.energyBarFill=undefined;this.energyValueText=undefined;this.bossHud=undefined;this.bossFill=undefined;this.bossText=undefined;
    if(this.levelId==='1-4'){
      const bg=this.add.rectangle(0,0,560,42,0x150e22,0.94).setOrigin(0.5,0).setStrokeStyle(1,0x9473bb);
      this.bossFill=this.add.rectangle(-248,25,496,10,0xc64470).setOrigin(0,0);
      const track=this.add.rectangle(0,30,500,14,0x492b4e).setStrokeStyle(1,0xd1a7d8);
      this.bossText=this.add.text(0,12,'',{fontFamily:GAME.MONO,fontSize:'12px',color:'#fce8ff'}).setOrigin(0.5);
      this.bossHud=this.add.container(GAME.WIDTH/2,75,[bg,track,this.bossFill,this.bossText]).setDepth(DEPTH.hud).setVisible(false);
    }
    if(level?.mission){
      this.missionText=this.add.text(GAME.WIDTH/2,44,'',{fontFamily:GAME.MONO,fontSize:'13px',color:'#fff4ba',backgroundColor:'#0b122099',padding:{x:8,y:3}}).setOrigin(0.5,0).setDepth(DEPTH.hud);
      if(this.levelId==='1-2'||this.levelId==='1-3'||this.levelId==='1-4'){
        const barX=238, barY=27, barW=92, barH=10;
        this.add.text(barX-6,barY,'⚡',{fontFamily:GAME.FONT,fontSize:'13px',color:'#63efff'}).setOrigin(1,0.5).setScrollFactor(0).setDepth(DEPTH.hud);
        this.add.rectangle(barX,barY,barW,barH,0x0f172a,0.9).setOrigin(0,0.5).setStrokeStyle(1.5,0x38bdf8,0.85).setScrollFactor(0).setDepth(DEPTH.hud);
        this.energyBarFill=this.add.rectangle(barX+1,barY,barW-2,barH-2,0x38bdf8,1).setOrigin(0,0.5).setScrollFactor(0).setDepth(DEPTH.hud+1);
        this.energyValueText=this.add.text(barX+barW+6,barY,'0',{fontFamily:GAME.MONO,fontSize:'12px',color:'#bae6fd'}).setOrigin(0,0.5).setScrollFactor(0).setDepth(DEPTH.hud);
      }
      this.refreshMission({remainingSeconds:level.mission.timerSeconds,rescued:0,required:level.mission.rescueIds.length,canExit:false,...(this.levelId==='1-2'?{timerRunning:false,weapons:0,energy:0,fragments:0,fragmentsRequired:1}:this.levelId==='1-3'?{timerRunning:false,weapons:2,energy:100,fragments:0,fragmentsRequired:3,switches:0,switchesRequired:2,gravityUnlocked:false,gravityDirection:1,gravityReady:false}:this.levelId==='1-4'?{timerRunning:true,weapons:2,energy:100,switches:0,switchesRequired:3,gravityUnlocked:true,gravityDirection:1,gravityReady:true,bossStarted:false}:{})});
    }
    this.refreshStats();

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('toast', ({ text }) => this.showToast(text)),
      bus.on('mission:changed',s=>this.refreshMission(s)),
    );

    if (level?.hint) {
      this.time.delayedCall(400, () => this.showToast(level.hint ?? ''));
    }

    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      this.touch = new TouchControls(this,Boolean(level?.mission),this.levelId!=='1-1',this.levelId==='1-3'||this.levelId==='1-4');
      // The center gap between movement and action buttons is touch-safe.
      this.toast.setPosition(GAME.WIDTH * 0.45, GAME.HEIGHT - 6);
      this.toast.setFontSize(13).setWordWrapWidth(410);
    }

    this.events.once('shutdown', () => {
      this.toastTimer?.remove(false);this.toastTimer=undefined;
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  private refreshStats(): void {
    this.coinsText.setText(`${gameState.coins}`);
    this.scoreText.setText(`SCORE ${gameState.score}`);
    // Keep the HUD compact even after hundreds of development clicks.
    const normalMax=this.levelId==='1-4'?5:3;
    if (gameState.lives > normalMax) {
      this.livesText.setText('♥ × ' + gameState.lives).setFontSize(16);
    } else {
      const filled = '♥'.repeat(gameState.lives);
      const empty = '♡'.repeat(Math.max(0, normalMax - gameState.lives));
      this.livesText.setText(filled + empty).setFontSize(normalMax===5?13:20);
    }
  }

  private refreshMission(s:import('@/types').MissionSnapshot):void {
    if(this.energyBarFill && this.energyValueText){
      const pct=Math.max(0,Math.min(100,s.energy??0));
      this.energyBarFill.setDisplaySize(Math.max(0,90*(pct/100)),8);
      this.energyBarFill.setFillStyle(pct<=0?0xef4444:pct<=30?0xfbbf24:0x38bdf8);
      this.energyValueText.setText(`${pct}`);
    }
    const minutes=Math.floor(s.remainingSeconds/60),seconds=String(s.remainingSeconds%60).padStart(2,'0');
    if(this.levelId==='1-4'){
      const gravity=s.gravityDirection===-1?'↑ CEILING':'↓ FLOOR';
      this.missionText?.setText(s.bossStarted?(s.coreNeutralized?'CORE SAFE • ESCAPE':s.bossDefeated?'E: NEUTRALIZE CORE':'BOSS ARENA • TIMER STOPPED')+'  •  ENERGY '+(s.energy??0)+'  •  G '+gravity:'SWITCHES '+(s.switches??0)+'/3  •  KEEPER '+s.rescued+'/1  •  '+minutes+':'+seconds+'  •  ENERGY '+(s.energy??100)+'  •  G '+gravity).setColor(!s.bossStarted&&s.remainingSeconds<=30?'#ff8b8b':'#e6d5ff');
      this.bossHud?.setVisible(Boolean(s.bossStarted));
      if(s.bossStarted){
        this.bossFill?.setDisplaySize(Math.max(0,496*(s.bossHp??1000)/(s.bossMaxHp??1000)),10);
        this.bossText?.setText('LORD VORTEX  •  '+(s.bossHp??1000)+'/1000  •  PHASE '+(s.bossPhase??1)+'  •  '+(s.bossStatus??''));
        this.bossText?.setColor(s.bossStatus?.includes('EXPOSED')?'#a4ffd9':s.bossStatus?.includes('WARNING')?'#ffda91':'#fce8ff');
      }
      return;
    }
    if(this.levelId==='1-3'){
      this.missionText?.setText(s.gravityUnlocked?'FRAGMENTS '+(s.fragments??0)+'/3  •  SWITCHES '+(s.switches??0)+'/2  •  '+minutes+':'+seconds+'  •  ENERGY '+(s.energy??0)+'  •  G '+(s.gravityDirection===-1?'↑ CEILING':'↓ FLOOR')+(s.gravityReady?'':' (WAIT)'):'LAB ENTRY  •  FIND REACTOR  •  G LOCKED  •  ENERGY '+(s.energy??100)).setColor(s.remainingSeconds<=30?'#ff8b8b':'#e6d5ff');return;
    }
    if(this.levelId==='1-2'){
      this.missionText?.setText(s.timerRunning?'RESCUED '+s.rescued+'/'+s.required+' • '+minutes+':'+seconds+' • CRYSTAL '+(s.fragments??0)+'/1':'WORKSHOP • EQUIP '+(s.weapons??0)+'/2 [E]').setColor(s.remainingSeconds<=30?'#ff8b8b':'#fff4ba');return;
    }
    this.missionText?.setText('RESCUED '+s.rescued+'/'+s.required+' • '+minutes+':'+seconds+' • '+(s.canExit?'EXIT OPEN':'FIND CAPTIVES')).setColor(s.remainingSeconds<=30?'#ff8b8b':'#fff4ba');
  }
  private showToast(text: string): void {
    this.toastTimer?.remove(false);
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.toastTimer=this.time.delayedCall(2400, () => {
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 300 });
        });
      },
    });
  }

  private pauseGame(): void {
    if (this.scene.isPaused(SCENES.GAME) || !this.scene.isActive(SCENES.GAME)) return;
    this.scene.pause(SCENES.GAME);
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelId });
  }
}
