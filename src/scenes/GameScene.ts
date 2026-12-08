import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TUNING } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';
import { sfx } from '@/core/sfx';
import { meleeHits } from '@/utils/melee';
import { TEX } from '@/core/textures';
import { createPlayer } from '@/content/player';
import type { Coin } from '@/entities/Coin';
import type { Enemy } from '@/entities/Enemy';
import { CityEnemy } from '@/entities/enemies/CityEnemy';
import { CityStage } from '@/systems/CityStage';
import { LabStage } from '@/systems/LabStage';
import { FortressStage } from '@/systems/FortressStage';
import { afterChapter, type CutsceneId } from '@/content/cutscenes';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { Npc } from '@/entities/Npc';
import type { Player } from '@/entities/Player';
import type { Spring } from '@/entities/Spring';
import { getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { LevelManager } from '@/systems/LevelManager';
import { MissionSystem } from '@/systems/MissionSystem';
import type { Captive } from '@/entities/Captive';
import { save } from '@/systems/SaveManager';
import { TuningPanel } from '@/ui/TuningPanel';
import type { LevelDef, RunResult } from '@/types';

export interface WorldGroups {
  coins: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  npcs: Phaser.Physics.Arcade.StaticGroup;
  springs: Phaser.Physics.Arcade.StaticGroup;
  hazards: Phaser.Physics.Arcade.StaticGroup;
  platforms: Phaser.Physics.Arcade.Group;
}

interface GameSceneData {
  levelId?: string;
}

/**
 * The level scene: builds the world, owns the player, and resolves every
 * interaction (collect, stomp, hurt, bounce, finish).
 *
 * Deliberately flat — you can read it top to bottom. Systems live in
 * `src/systems` so this file stays about *rules*, not plumbing.
 */
export class GameScene extends Phaser.Scene {
  groups!: WorldGroups;
  level!: LevelManager;
  player!: Player;
  levelDef!: LevelDef;
  captives: Captive[] = [];
  mission?: MissionSystem;
  city?: CityStage;
  lab?: LabStage;
  fortress?: FortressStage;
  private meleeTargets = new Set<Enemy>();
  private lastMissionSecond = -1;
  private lastGravityReady = false;
  private goalLabel?: Phaser.GameObjects.Text;
  private lastGoalNotice = -10000;

  private cinematicPending = false;
  private finished = false;
  private dying = false;
  private tuning?: TuningPanel;
  /** Last-seen platform positions, so we can compute their per-frame motion. */
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }

    this.levelDef = def;
    this.finished = false;
    this.dying = false;
    this.cinematicPending=false;
    this.platformPrev.clear();
    this.captives=[];
    this.city=undefined;this.lab=undefined;this.fortress=undefined;this.meleeTargets.clear();
    this.mission=def.mission?new MissionSystem(def.mission):undefined;
    this.lastMissionSecond=-1;this.lastGravityReady=false;this.lastGoalNotice=-10000;this.goalLabel=undefined;
    gameState.startLevel(def.id);
    input.clearTransient();

    this.physics.world.gravity.y = TUNING.gravity;

    const theme = resolveTheme(def.theme);
    const bgKey='campaign-bg-'+def.id.split('-')[1];
    if(this.textures.exists(bgKey)) {
      const bg=this.add.image(GAME.WIDTH/2,GAME.HEIGHT/2,bgKey);
      bg.setScale(Math.max(GAME.WIDTH/bg.width,GAME.HEIGHT/bg.height)).setScrollFactor(0).setDepth(DEPTH.background);
      this.add.rectangle(0,0,GAME.WIDTH,GAME.HEIGHT,0x0b1220,0.16).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.background+1);
    } else createBackground(this,theme,(def.map[0]?.length??0)*GAME.TILE_SIZE);

    this.groups = {
      coins: this.physics.add.group({ allowGravity: false }),
      enemies: this.physics.add.group(),
      npcs: this.physics.add.staticGroup(),
      springs: this.physics.add.staticGroup(),
      hazards: this.physics.add.staticGroup(),
      platforms: this.physics.add.group({ allowGravity: false }),
    };

    this.level = new LevelManager(this, def);
    if((def.id==='1-2'||def.id==='1-3'||def.id==='1-4')&&this.mission)this.city=new CityStage(this);
    if((def.id==='1-3'||def.id==='1-4')&&this.mission)this.lab=new LabStage(this);
    if(def.id==='1-4'&&this.mission)this.fortress=new FortressStage(this);
    this.level.build();
    const spawn = this.level.tileToWorld(def.playerStart.x, def.playerStart.y);
    this.player = createPlayer(this, spawn.x, spawn.y);
    if(this.fortress)this.player.gravityUnlocked=true;
    if(this.mission && this.level.goal) {
      this.goalLabel=this.add.text(this.level.goal.x,this.level.goal.y-60,'',{fontFamily:GAME.FONT,fontSize:'14px',color:'#ffd166',backgroundColor:'#0b1220',padding:{x:6,y:4}}).setOrigin(0.5).setDepth(DEPTH.items+2);
      this.refreshMission();
    }

    this.setupCamera();
    this.setupCollisions();

    // HUD is a parallel scene so it never scrolls or fades with the camera.
    this.scene.launch(SCENES.HUD, { levelId: def.id });
    this.scene.bringToTop(SCENES.HUD);

    bus.emit('level:started', {
      levelId: def.id,
      name: def.name,
      hint: def.hint,
      lives: gameState.lives,
      coins: gameState.coins,
      score: gameState.score,
    });

    this.bindKeys();

    this.events.once('shutdown', () => {
      this.scene.stop(SCENES.HUD);
      this.tuning?.destroy();
      this.tuning = undefined;
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;

    // Live-tunable gravity.
    this.physics.world.gravity.y = TUNING.gravity;

    if (this.finished || this.dying || this.cinematicPending) return;

    if(this.mission) {
      this.mission.tick(delta);
      if(this.mission.snapshot().remainingSeconds!==this.lastMissionSecond)this.refreshMission();
      if(this.mission.expired){bus.emit('toast',{text:this.fortress?'The Gravity Core activated! Retry the fortress.':this.lab?'The reactor collapsed! Retry the laboratory.':'Time is up! Retry the rescue mission.'});this.killPlayer();return;}
      this.updateRescue();
      if(this.cinematicPending)return;
    }
    const flip=input.consumeGravity();
    this.lab?.update(time,delta,flip);
    if(this.finished||this.dying||this.cinematicPending)return;
    this.player.update(time, delta);
    this.updateMelee(time);
    const blast=input.consumeBlast();
    this.city?.update(time,delta,blast);
    if(this.finished||this.dying)return;
    this.fortress?.update(delta);
    if(this.cinematicPending)return;
    if(this.lab && this.player.gravityUnlocked) {
      const ready=this.player.canFlipGravity(time);
      if(ready!==this.lastGravityReady)this.refreshMission();
    }
    this.carryRiders();

    if (this.player.y > this.level.heightPx + 120 || this.player.y < -120 || this.player.x < -80 || this.player.x > this.level.widthPx + 80) this.killPlayer();
  }

  /* ------------------------------------------------------------- setup */

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.widthPx, Math.max(this.level.heightPx, GAME.HEIGHT));
    cam.startFollow(this.player, true, 0.14, 0.14);
    cam.setDeadzone(150, 90);
    cam.fadeIn(220, 0, 0, 0);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.level.solids);
    // Hold Down/S (or the mobile down button) to drop through one-way platforms.
    // Solid ground is never bypassed.
    this.physics.add.collider(this.player, this.level.oneways, undefined, () => !input.down);
    this.physics.add.collider(this.player, this.groups.platforms);

    this.physics.add.collider(this.groups.enemies, this.level.solids);
    this.physics.add.collider(this.groups.enemies, this.level.oneways);
    this.physics.add.collider(this.groups.enemies, this.groups.platforms);
    this.physics.add.collider(this.groups.enemies, this.groups.enemies);

    this.physics.add.overlap(this.player, this.groups.coins, (_p, object) => {
      this.handleCoin(object as Coin);
    });

    this.physics.add.overlap(this.player, this.groups.enemies, (_p, object) => {
      this.handleEnemy(object as Enemy);
    });

    this.physics.add.overlap(this.player, this.groups.hazards, () => {
      this.killPlayer();
    });

    this.physics.add.overlap(this.player, this.groups.springs, (_p, object) => {
      this.handleSpring(object as Spring);
    });

    this.physics.add.overlap(this.player, this.groups.npcs, (_p, object) => {
      (object as Npc).talk(this.time.now);
    });

    if (this.level.goal) {
      this.physics.add.overlap(this.player, this.level.goal, () => {
        this.completeLevel();
      });
    }
  }

  private bindKeys(): void {
    this.input.keyboard?.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard?.on('keydown-P', () => this.pauseGame());
    this.input.keyboard?.on('keydown-R', () => {
      if (!this.finished && !this.dying && !this.cinematicPending) this.scene.restart({ levelId: this.levelDef.id });
    });
    this.input.keyboard?.on('keydown-BACKTICK', () => {
      if (!this.tuning) this.tuning = new TuningPanel(this);
      this.tuning.toggle();
    });
  }

  /* ------------------------------------------------------- interaction */

  refreshMission():void {
    if(!this.mission)return;
    const s=this.mission.snapshot();this.lastMissionSecond=s.remainingSeconds;
    if(this.lab){s.gravityDirection=this.player?.gravitySign??1;s.gravityReady=this.player?.canFlipGravity(this.time.now)??false;this.lastGravityReady=s.gravityReady;}
    this.fortress?.snapshot(s);
    this.goalLabel?.setText(s.canExit?'EXIT OPEN':this.fortress?'LOCKED • DEFEAT TITAN AND NEUTRALIZE CORE':this.lab?'LOCKED • FRAGMENTS '+(s.fragments??0)+'/3 • SWITCHES '+(s.switches??0)+'/2':'LOCKED '+s.rescued+'/'+s.required+(this.city?' • CRYSTAL '+(s.fragments??0)+'/1':'')).setColor(s.canExit?'#8df7d0':'#ffd166');
    if(this.level.goal){if(s.canExit)this.level.goal.clearTint();else this.level.goal.setTint(0xb5a096);}
    bus.emit('mission:changed',s);
  }
  private updateRescue():void {
    if(!this.mission)return;
    const near=this.captives.filter(c=>c.active&&c.near(this.player.x,this.player.y)).sort((a,b)=>Math.hypot(a.x-this.player.x,a.y-this.player.y)-Math.hypot(b.x-this.player.x,b.y-this.player.y))[0];
    for(const c of this.captives)if(c.active)c.highlight(c===near);
    if(!input.consumeInteract())return;
    if(this.lab?.interact()||this.fortress?.interact()||this.city?.interact())return;
    if(near&&this.fortress&&!this.mission.allSwitches){bus.emit('toast',{text:'Keeper: Activate all three security switches to unlock my cage!'});return;}
    if(!near||!this.mission.rescue(near.rescueId))return;
    near.release();this.player.rescuePose(this.time.now);gameState.addScore(100);sfx.play('rescue');
    this.burst(near.x,near.y-15,0x7ef2d0,12);this.refreshMission();
    bus.emit('toast',{text:near.npcName==='Keeper'&&this.fortress?'Keeper: The arena is open! Stop Vortex and destroy the Gravity Core.':near.npcName==='Keeper'?'Keeper: These creatures follow someone’s orders. Come to my workshop!':near.npcName+' is safe! +100 points'+(this.mission.canExit()?' — exit open!':'')});
  }
  private handleCoin(coin: Coin): void {
    if (this.finished || this.dying || !coin.collect()) return;
    gameState.addCoin();
    sfx.play('coin');
    this.burst(coin.x, coin.y, 0xffd166, 6);
  }

  private updateMelee(time: number): void {
    // Always consume the edge so a press cannot carry into another chapter.
    const pressed = input.consumeMelee();
    if (this.levelDef.id !== '1-1' && !(this.city&&this.mission?.hasWeapon('guardian-blade'))) return;
    if (pressed && this.player.beginMelee(time)) {this.meleeTargets.clear();this.fortress?.beginMelee();sfx.play('slash');}
    if (!this.player.isMeleeActive(time)) return;
    this.fortress?.melee();
    for (const child of this.groups.enemies.getChildren()) {
      const enemy = child as Enemy;
      this.tryMeleeHit(enemy, time);
    }
  }

  private tryMeleeHit(enemy: Enemy, time: number): boolean {
    if ((this.levelDef.id !== '1-1'&&!this.city) || this.meleeTargets.has(enemy) || !enemy.alive || !enemy.active || !enemy.body.enable ||
        !this.player.isMeleeActive(time) ||
        !meleeHits(this.player.body, enemy.body, this.player.direction)) return false;
    this.meleeTargets.add(enemy);
    this.hitEnemy(enemy,60,time);
    return true;
  }

  hitEnemy(enemy:Enemy,amount:number,time:number):void{
    if(this.finished||this.dying||!enemy.alive)return;
    const defeated=enemy instanceof CityEnemy?enemy.damage(amount,time):(enemy.kill(),true);
    this.burst(enemy.x,enemy.y,0x7eefff,defeated?10:4);
    if(defeated){gameState.addScore(enemy.points);if(this.levelDef.id==='1-2'&&enemy instanceof CityEnemy&&enemy.elite)this.city?.eliteDefeated(enemy.x,enemy.y);}
    this.cameras.main.shake(65,0.0035);
  }
  damagePlayer(fromX:number):void {
    if(this.finished||this.dying||!this.player.hurt(fromX,this.time.now))return;
    sfx.play('hurt');this.burst(this.player.x,this.player.y,0xff6b6b,5);
    if(!gameState.loseLife())this.gameOver();
  }
  private handleEnemy(enemy: Enemy): void {
    if (this.finished || this.dying || !enemy.alive) return;
    if (this.tryMeleeHit(enemy, this.time.now) || (this.player.isMeleeActive(this.time.now)&&this.meleeTargets.has(enemy))) return;

    const player = this.player;
    const stomping = player.gravitySign === 1
      ? player.body.velocity.y > 40 && player.body.bottom <= enemy.body.top + 18
      : player.body.velocity.y < -40 && player.body.top >= enemy.body.bottom - 18;

    if (stomping) {
      this.hitEnemy(enemy,60,this.time.now);
      sfx.play('stomp');
      player.bounce();
      this.burst(enemy.x, enemy.y, 0x9a6cff, 8);
      this.cameras.main.shake(70, 0.0035);
      return;
    }

    this.damagePlayer(enemy.x);
  }

  private handleSpring(spring: Spring): void {
    if (this.finished || this.dying) return;
    const player = this.player;
    // Only launch when not already travelling upward: avoids re-triggering.
    if (player.gravitySign * player.body.velocity.y < -50 || !spring.canTrigger()) return;
    spring.trigger();
    sfx.play('spring');
    player.springBounce();
    this.burst(spring.x, spring.y - 8, 0xff8ba5, 6);
  }

  /* ------------------------------------------------------------- state */

  private killPlayer(): void {
    if (this.dying || this.finished) return;
    this.dying = true;

    this.player.kill();
    sfx.play('hurt');
    const alive = gameState.loseLife();
    this.cameras.main.shake(140, 0.009);

    this.time.delayedCall(780, () => {
      if (alive) this.scene.restart({ levelId: this.levelDef.id });
      else this.gameOver();
    });
  }

  private gameOver(): void {
    if (this.finished) return;
    this.finishRun('gameover');
  }

  private completeLevel(): void {
    if (this.finished || this.dying) return;
    if(this.mission&&!this.mission.canExit()){
      if(this.time.now-this.lastGoalNotice>1800){this.lastGoalNotice=this.time.now;const s=this.mission.snapshot();bus.emit('toast',{text:this.fortress?'Exit locked — rescue Keeper, defeat the Titan and neutralize the Gravity Core.':this.lab?'Exit locked — collect all three fragments and activate both switches.':'Exit locked — complete all objectives ('+s.rescued+'/'+s.required+' rescued'+(this.city?', gravity crystal required':'')+').'});}
      return;
    }
    this.finished = true;

    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;

    save.recordBest(this.levelDef.id, {
      coins: gameState.levelCoins,
      score: gameState.score,
    });

    const next = nextLevel(this.levelDef.id);
    if (next) save.unlock(next.id);

    bus.emit('level:complete', {
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.score,
      lives: gameState.lives,
    });

    this.burst(this.player.x, this.player.y - 24, 0x7ef2d0, 18);
    sfx.play('complete');
    this.cameras.main.flash(180, 255, 255, 255);

    this.time.delayedCall(550, () => this.finishRun('complete'));
  }

  private finishRun(outcome: RunResult['outcome']): void {
    if (this.finished && outcome === 'gameover') return;
    this.finished = true;

    const result: RunResult = {
      outcome,
      levelId: this.levelDef.id,
      coins: gameState.coins,
      score: gameState.score,
      lives: outcome === 'gameover' ? 0 : gameState.lives,
    };

    this.scene.stop(SCENES.HUD);
    const cinematic=outcome==='complete'?afterChapter(result.levelId):undefined;
    if(cinematic)this.scene.start(SCENES.CUTSCENE,{id:cinematic,next:'result',result});
    else this.scene.start(SCENES.RESULT,result);
  }

  /** Pause both live scenes; resume the same attempt rather than restarting it. */
  showStoryMoment(id:CutsceneId):boolean {
    if(this.finished||this.dying||this.cinematicPending||save.hasSeenCutscene(id))return false;
    this.cinematicPending=true;
    input.resetForCutscene();
    this.events.once('resume',()=>{this.cinematicPending=false;input.resetForCutscene();});
    this.scene.pause(SCENES.HUD);
    this.scene.pause();
    this.scene.launch(SCENES.CUTSCENE,{id,next:'resume'});
    this.scene.bringToTop(SCENES.CUTSCENE);
    return true;
  }

  private pauseGame(): void {
    if (this.finished || this.dying || this.cinematicPending) return;
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  /* -------------------------------------------------------- platform ride */

  /**
   * Carry whoever stands on a moving platform by its per-frame motion.
   *
   * We cannot use `platform.body.deltaX()` here: Arcade resets its delta after
   * the physics step, so by the time the scene's `update` runs it is always 0.
   * Instead we remember where each platform was last frame and move the rider
   * by the difference.
   */
  private carryRiders(): void {
    const body = this.player.body;
    const seen = new Set<MovingPlatform>();

    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      const platformBody = platform.body;
      if (!platformBody || !platformBody.enable) continue;

      seen.add(platform);
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if (dx === 0 && dy === 0) continue;

      if (this.player.gravitySign!==1 || !body.blocked.down) continue;
      if (Math.abs(body.bottom - platformBody.top) > 8) continue;
      if (body.right <= platformBody.left || body.left >= platformBody.right) continue;

      this.player.x += dx;
      this.player.y += dy;
    }

    for (const platform of this.platformPrev.keys()) {
      if (!seen.has(platform)) this.platformPrev.delete(platform);
    }
  }

  /* ------------------------------------------------------------ effects */

  private burst(x: number, y: number, tint: number, quantity: number): void {
    const emitter = this.add.particles(x, y, TEX.particle, {
      speed: { min: 60, max: 190 },
      angle: { min: 200, max: 340 },
      lifespan: 420,
      gravityY: 520,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(quantity);
    this.time.delayedCall(700, () => emitter.destroy());
  }
}
