import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import { Button } from '@/ui/Button';
import type { RunResult } from '@/types';

/** End-of-level / game-over screen. */
export class ResultScene extends Phaser.Scene {
  private result!: RunResult;

  constructor() {
    super(SCENES.RESULT);
  }

  create(data: RunResult): void {
    this.result = data;
    const complete = data.outcome === 'complete';
    const victory = complete && data.levelId === '1-4';
    const level = getLevel(data.levelId);
    const next = nextLevel(data.levelId);
    const best = save.bestFor(data.levelId);

    if(victory&&this.textures.exists('campaign-bg-1')){
      const bg=this.add.image(GAME.WIDTH/2,GAME.HEIGHT/2,'campaign-bg-1');bg.setScale(Math.max(GAME.WIDTH/bg.width,GAME.HEIGHT/bg.height)).setDepth(DEPTH.background-1);
    }
    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, complete ? 0x10251c : 0x26141a, victory?0.82:0.92)
      .setOrigin(0)
      .setDepth(DEPTH.background);

    this.add
      .text(GAME.WIDTH / 2, 118, victory ? 'CAMPAIGN COMPLETE' : complete ? 'LEVEL COMPLETE' : 'GAME OVER', {
        fontFamily: GAME.FONT,
        fontSize: '54px',
        fontStyle: 'bold',
        color: complete ? '#b7f0c8' : '#ffb4b4',
        stroke: '#0b1220',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.add
      .text(GAME.WIDTH / 2, 172, level?.name ?? data.levelId, {
        fontFamily: GAME.FONT,
        fontSize: '20px',
        color: '#eaf3ff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    if(complete&&data.levelId==='1-2')this.add.text(GAME.WIDTH/2,205,'The gravity crystal reveals Vortex’s secret laboratory…',{fontFamily:GAME.FONT,fontSize:'15px',color:'#d8b4ff'}).setOrigin(0.5).setDepth(DEPTH.overlay);
    if(complete&&data.levelId==='1-3')this.add.text(GAME.WIDTH/2,205,'Vortex: Keeper is mine. Come to the fortress if you dare.',{fontFamily:GAME.FONT,fontSize:'15px',color:'#d8b4ff'}).setOrigin(0.5).setDepth(DEPTH.overlay);
    if(victory){
      this.add.text(GAME.WIDTH/2,205,'Keeper is safe. Meadow World remembers its Last Guardian.',{fontFamily:GAME.FONT,fontSize:'16px',color:'#b7f0c8'}).setOrigin(0.5).setDepth(DEPTH.overlay);
      const shard=this.add.star(GAME.WIDTH/2-175,356,4,3,9,0xd3a0ff).setDepth(DEPTH.overlay);
      this.tweens.add({targets:shard,alpha:0.35,scale:1.4,duration:650,yoyo:true,repeat:-1});
      this.add.text(GAME.WIDTH/2,356,'Yet a tiny fragment still glows in the ruins…',{fontFamily:GAME.FONT,fontSize:'14px',color:'#d9b4ff'}).setOrigin(0.5).setDepth(DEPTH.overlay);
    }
    const formatStat = (label: string, value: number) =>
      `${label.padEnd(18, ' ')}${String(value).padStart(5, ' ')}`;
    const lines = complete
      ? [
          formatStat('Coins collected', data.coins),
          formatStat('Score', data.score),
          formatStat('Lives remaining', data.lives),
        ]
      : [formatStat('Coins collected', data.coins), formatStat('Score', data.score)];

    this.add
      .text(GAME.WIDTH / 2, 232, lines.join('\n'), {
        fontFamily: GAME.MONO,
        fontSize: '17px',
        color: '#dbe7ff',
        align: 'left',
        lineSpacing: 8,
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.overlay);

    if (complete && best) {
      this.add
        .text(
          GAME.WIDTH / 2,
          328,
          `best on this level   ${best.coins} coins  ·  ${best.score} pts`,
          {
            fontFamily: GAME.MONO,
            fontSize: '13px',
            color: '#9fb4cc',
          },
        )
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
    }

    if (complete && next) {
      new Button(this, GAME.WIDTH / 2, 392, `Next: ${next.name}`, {
        primary: true,
        onClick: () => this.startNext(next.id),
      });
      new Button(this, GAME.WIDTH / 2, 452, 'Retry this level', { onClick: () => this.retry() });
    } else {
      new Button(this, GAME.WIDTH / 2, 392, complete ? 'Back to level select' : 'Try again', {
        primary: !complete,
        onClick: () => (complete ? this.toSelect() : this.retry()),
      });
      new Button(this, GAME.WIDTH / 2, 452, victory?'Replay final chapter':'Level select', { onClick: () => victory?this.retry():this.toSelect() });
    }

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 26,
        complete && next
          ? 'ENTER  next      R  retry      ESC  level select'
          : 'ENTER / ESC  level select      R  retry',
        { fontFamily: GAME.MONO, fontSize: '12px', color: '#c9d6e8' },
      )
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (complete && next) this.startNext(next.id);
      else this.toSelect();
    });
    this.input.keyboard?.on('keydown-ESC', () => this.toSelect());
    this.input.keyboard?.on('keydown-R', () => this.retry());
  }

  private startNext(levelId: string): void {
    gameState.startLevel(levelId);
    this.scene.start(SCENES.GAME, { levelId });
  }

  private retry(): void {
    gameState.startRun(this.result.levelId);
    this.scene.start(SCENES.GAME, { levelId: this.result.levelId });
  }

  private toSelect(): void {
    bus.emit('toast', { text: '' });
    gameState.reset();
    this.scene.start(SCENES.LEVEL_SELECT);
  }
}
