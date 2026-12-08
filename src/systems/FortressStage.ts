import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { bus } from '@/core/EventBus';
import { sfx } from '@/core/sfx';
import { gameState } from '@/systems/GameState';
import { TitanFight } from '@/systems/TitanFight';
import { meleeHits } from '@/utils/melee';
import type { GameScene } from '@/scenes/GameScene';
import type { SpawnSpec, MissionSnapshot } from '@/types';

type Gate = {view:Phaser.GameObjects.Rectangle;label:Phaser.GameObjects.Text};
export class FortressStage {
  readonly fight=new TitanFight();
  private entry?:Gate;
  private exit?:Gate;
  private boss?:Phaser.GameObjects.Sprite;
  private weakGlow?:Phaser.GameObjects.Arc;
  private core?:Phaser.GameObjects.Container;
  private coreLabel?:Phaser.GameObjects.Text;
  private lane?:Phaser.GameObjects.Rectangle;
  private started=false;
  private meleeUsed=false;
  private attackHit=false;
  private recharge=0;
  private centerX=0;
  private floor=480;
  private readonly roof=128;
  constructor(private scene:GameScene){}
  private get mission(){return this.scene.mission!;}
  private announce(text:string){bus.emit('toast',{text});}
  private makeGate(x:number,label:string):Gate {
    const s=this.scene;
    const view=s.add.rectangle(x,(this.floor+this.roof)/2,22,this.floor-this.roof,0x3b214d).setStrokeStyle(3,0xc892ff).setDepth(DEPTH.tiles+2);
    s.physics.add.existing(view,true);s.level.solids.add(view);
    const text=s.add.text(x-18,304,label,{fontFamily:GAME.FONT,fontSize:'13px',color:'#eed5ff',align:'right',backgroundColor:'#171324',padding:{x:6,y:4}}).setOrigin(1,0.5).setDepth(DEPTH.items+2);
    return {view,label:text};
  }
  private setGate(g:Gate|undefined,closed:boolean,label:string):void{
    if(!g)return;
    (g.view.body as Phaser.Physics.Arcade.StaticBody).enable=closed;g.view.setVisible(closed);
    g.label.setText(label).setColor(closed?'#eed5ff':'#9fffd0');
  }
  spawn(spec:SpawnSpec):Phaser.GameObjects.GameObject {
    const s=this.scene,{x,y,type}=spec;
    if(type==='gate.fortress'){this.entry=this.makeGate(x,'FORTRESS SEALED\n3 switches + Keeper');return this.entry.view;}
    if(type==='gate.core'){this.exit=this.makeGate(x,'CORE SEALED\nDefeat the Titan');return this.exit.view;}
    if(type==='boss.vortex'){
      this.centerX=x;this.floor=y+16;
      // ~210px visible height vs ~42px hero. No giant contact collider.
      this.boss=s.add.sprite(x,this.floor+20,'titan-custom',0).setOrigin(0.5,1).setFlipX(true).setDepth(DEPTH.enemies).setVisible(false);
      this.weakGlow=s.add.circle(x-24,this.floor-127,24,0xd6acff,0.30).setStrokeStyle(3,0xffe3ff).setDepth(DEPTH.effects).setVisible(false);
      this.lane=s.add.rectangle(x,300,1,1,0xff4e83,0.24).setStrokeStyle(2,0xffd166).setDepth(DEPTH.hazards+1).setVisible(false);
      return this.boss;
    }
    const core=s.add.container(x,y).setDepth(DEPTH.items+2);
    const g=s.add.graphics();
    g.fillStyle(0x21142e).fillRoundedRect(-27,-42,54,58,5);
    g.lineStyle(2,0x9872b7).strokeRoundedRect(-27,-42,54,58,5);
    g.fillStyle(0xc46bff).fillTriangle(0,-40,-15,-15,15,-15);
    g.fillTriangle(0,10,-15,-15,15,-15);
    g.lineStyle(3,0xffcbff).lineBetween(0,-33,0,2);
    this.coreLabel=s.add.text(0,-49,'GRAVITY CORE',{fontFamily:GAME.FONT,fontSize:'13px',color:'#e9baff',stroke:'#120d1e',strokeThickness:4}).setOrigin(0.5,1);
    core.add([g,this.coreLabel]);this.core=core;return core;
  }
  blocksShot(x:number):boolean {
    return [this.entry,this.exit].some(g=>g&&(g.view.body as Phaser.Physics.Arcade.StaticBody).enable&&Math.abs(x-g.view.x)<16);
  }
  interact():boolean{
    const p=this.scene.player;
    if(!this.core||Math.abs(p.x-this.core.x)>54||Math.abs(p.body.center.y-this.core.y)>52)return false;
    if(!this.mission.neutralizeCore()){
      if(!this.mission.snapshot().coreNeutralized)this.announce('Destroy Vortex before neutralizing the core.');
      return true;
    }
    this.core.setAlpha(0.45);this.coreLabel?.setText('✓ CORE NEUTRALIZED').setColor('#a4ffd9');
    gameState.addScore(250);sfx.play('complete');this.scene.cameras.main.flash(420,200,150,255);
    this.scene.refreshMission();this.announce('Keeper: You did it! The Gravity Core is neutralized. Escape through the final exit!');
    return true;
  }
  snapshot(s:MissionSnapshot):void {
    if(!this.started)return;
    s.bossHp=this.fight.hp;s.bossMaxHp=this.fight.maxHp;s.bossPhase=this.fight.phase;
    s.bossStatus=this.fight.defeated?'DEFEATED — NEUTRALIZE CORE':this.fight.vulnerable?'CORE EXPOSED — ATTACK!':this.fight.state==='intro'?'VORTEX TRANSFORMS':this.fight.state==='telegraph'?'WARNING: '+this.fight.attack.toUpperCase():'DODGE: '+this.fight.attack.toUpperCase();
  }
  beginMelee():void{this.meleeUsed=false;}
  private get weakBounds(){
    return {left:this.centerX-50,right:this.centerX+2,top:this.floor-151,bottom:this.floor-103};
  }
  melee():void{
    if(!this.started||this.meleeUsed||!this.fight.vulnerable)return;
    const p=this.scene.player;
    if(meleeHits(p.body,this.weakBounds,p.direction)){
      this.meleeUsed=true;this.hit(60);
    }
  }
  projectile(previousX:number,x:number,y:number):boolean{
    if(!this.started||this.fight.defeated)return false;
    const w=this.weakBounds;
    if(Math.max(previousX,x)<w.left||Math.min(previousX,x)>w.right||y<w.top-8||y>w.bottom+8)return false;
    if(this.fight.vulnerable)this.hit(80);
    return true;
  }
  private hit(amount:number):void{
    if(!this.fight.damage(amount))return;
    this.scene.cameras.main.shake(90,0.005);sfx.play('stomp');
    if(this.fight.defeated){
      this.boss?.setFrame(7);this.lane?.setVisible(false);this.weakGlow?.setVisible(false);
      this.setGate(this.exit,false,'CORE ACCESS OPEN');
      if(this.mission.defeatBoss()){gameState.addScore(1000);sfx.play('complete');}
      this.announce('Vortex falls! Press E at the Gravity Core, then escape with Keeper.');
    }
    this.scene.refreshMission();
  }
  private enter():void{
    if(!this.mission.beginBoss())return;
    this.started=true;this.boss?.setVisible(true);
    this.setGate(this.entry,true,'ARENA SEALED');
    this.scene.city?.clearShots();
    this.scene.cameras.main.flash(450,140,65,230);sfx.play('gravity');
    this.announce('Vortex: Witness the power of the Gravity Core! THE GRAVITY TITAN RISES.');
    this.scene.refreshMission();
    this.scene.showStoryMoment('titan');
  }
  private prepareLane():void{
    if(!this.lane)return;
    const left=(this.entry?.view.x??this.centerX-400)+12;
    const right=(this.exit?.view.x??this.centerX+180)-12;
    const p=this.scene.player;
    let x=(left+right)/2,y=this.floor-38,w=right-left,h=76;
    if(this.fight.attack==='punch'){x=this.centerX-32;y=this.floor-100;w=240;h=200;}
    if(this.fight.attack==='beam'){y=Phaser.Math.Clamp(p.body.center.y,this.roof+36,this.floor-36);h=64;}
    if(this.fight.attack==='ceiling'){y=this.roof+40;h=80;}
    if(this.fight.attack==='pulse'){y=p.gravitySign===1?this.floor-52:this.roof+52;h=104;}
    this.lane.setPosition(x,y).setSize(w,h).setFillStyle(0xffbc66,0.22).setStrokeStyle(2,0xffd166).setVisible(true);
    this.boss?.setFrame(3);this.weakGlow?.setVisible(false);this.attackHit=false;
  }
  update(delta:number):void{
    const p=this.scene.player;
    if(p.dead)return;
    if(!this.started){
      const open=this.mission.readyForBoss;
      this.setGate(this.entry,!open,open?'ENTER TITAN ARENA':'FORTRESS SEALED\n3 switches + Keeper');
      if(open&&this.entry&&p.x>this.entry.view.x+52)this.enter();
      return;
    }
    if(this.fight.defeated)return;
    this.recharge+=delta;
    if(this.recharge>=1000){this.recharge%=1000;if(this.mission.refill(10))this.scene.refreshMission();}
    if(this.fight.tick(delta)){
      if(this.fight.state==='telegraph'){this.prepareLane();sfx.play('gravity');}
      else if(this.fight.state==='attack'){
        this.lane?.setFillStyle(0xff3d72,0.73).setStrokeStyle(3,0xffd3e1);
        this.boss?.setFrame(this.fight.attack==='beam'?5:4);
        this.scene.cameras.main.shake(160,0.006);sfx.play(this.fight.attack==='beam'?'blast':'stomp');
      }else if(this.fight.state==='recover'){
        this.lane?.setVisible(false);this.boss?.setFrame(6);this.weakGlow?.setVisible(true);
      }
      this.scene.refreshMission();
    }
    if(this.fight.state==='attack'&&this.lane&&!this.attackHit){
      const r=this.lane,b=p.body;
      if(b.right>r.x-r.width/2&&b.left<r.x+r.width/2&&b.bottom>r.y-r.height/2&&b.top<r.y+r.height/2){
        this.attackHit=true;this.scene.damagePlayer(this.centerX);
      }
    }
  }
}
