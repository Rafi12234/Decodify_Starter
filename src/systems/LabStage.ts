import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { bus } from '@/core/EventBus';
import { sfx } from '@/core/sfx';
import { TEX } from '@/core/textures';
import { gameState } from '@/systems/GameState';
import type { GameScene } from '@/scenes/GameScene';
import type { SpawnSpec } from '@/types';
import type { GravitySign } from '@/utils/gravity';

type Objective = {id:string;kind:'reactor'|'switch'|'fragment';side:GravitySign;view:Phaser.GameObjects.Container;label:Phaser.GameObjects.Text};
type Laser = {beam:Phaser.GameObjects.Rectangle; warning:Phaser.GameObjects.Text;clock:number};
export class LabStage {
  private objectives:Objective[]=[];
  private lasers:Laser[]=[];
  private gate?:Phaser.GameObjects.Rectangle;
  private gateLabel?:Phaser.GameObjects.Text;
  constructor(private scene:GameScene){}
  private get mission(){return this.scene.mission!;}
  private announce(text:string){bus.emit('toast',{text});}
  spawn(spec:SpawnSpec):Phaser.GameObjects.GameObject {
    const s=this.scene,{x,y,type}=spec;
    if(type==='gate.lab'){
      // Full-height access barrier opens only after the introductory ceiling switch.
      this.gate=s.add.rectangle(x,304,20,352,0x413060).setStrokeStyle(3,0xc7a1ff).setDepth(DEPTH.tiles+2);
      s.physics.add.existing(this.gate,true);s.level.solids.add(this.gate);
      this.gateLabel=s.add.text(x-12,310,'SECURITY LOCK\nActivate ceiling switch',{fontFamily:GAME.FONT,fontSize:'13px',color:'#f5d7ff',align:'right',backgroundColor:'#12142a',padding:{x:6,y:4}}).setOrigin(1,0.5).setDepth(DEPTH.npcs);
      return this.gate;
    }
    if(type==='hazard.ceiling-spike'){
      const spike=s.add.image(x,y,TEX.spike).setFlipY(true).setDepth(DEPTH.hazards);
      s.physics.add.existing(spike,true);
      const body=spike.body as Phaser.Physics.Arcade.StaticBody;
      body.setSize(28,15);body.setOffset(2,0);
      s.groups.hazards.add(spike);return spike;
    }
    if(type==='hazard.toxic'){
      const width=Number(spec.width??1)*32;
      const pool=s.add.rectangle(x,y+9,width,24,0x57e6a0,0.85).setStrokeStyle(3,0xafffd0).setDepth(DEPTH.hazards);
      s.physics.add.existing(pool,true);s.groups.hazards.add(pool);
      s.tweens.add({targets:pool,alpha:0.55,duration:320,yoyo:true,repeat:-1});return pool;
    }
    if(type==='hazard.laser'){
      const beam=s.add.rectangle(x,y,12,Number(spec.height??4)*32,0xff527a,0.12).setStrokeStyle(2,0xfec7d2).setDepth(DEPTH.hazards);
      const warning=s.add.text(x,y-Number(spec.height??4)*16-8,'LASER',{fontFamily:GAME.MONO,fontSize:'11px',color:'#ffe3a1',backgroundColor:'#171323'}).setOrigin(0.5,1).setDepth(DEPTH.hazards+1);
      this.lasers.push({beam,warning,clock:Number(spec.offset??0)});return beam;
    }
    if(type==='lab.log'){
      const sign=s.add.container(x,y).setDepth(DEPTH.items+1);
      sign.add(s.add.rectangle(0,-18,116,36,0x152b40).setStrokeStyle(2,0x56d9f3));
      sign.add(s.add.text(0,-18,String(spec.text??'RESEARCH FACILITY'),{fontFamily:GAME.FONT,fontSize:'12px',color:'#d6f6ff',align:'center',wordWrap:{width:108}}).setOrigin(0.5));
      return sign;
    }
    const kind=type==='pickup.gravity'?'reactor':type==='switch.security'?'switch':'fragment';
    const side:GravitySign=spec.side==='ceiling'?-1:1;
    const view=s.add.container(x,y).setDepth(DEPTH.items+2);
    const graphics=s.add.graphics();
    const color=kind==='reactor'?0xb68cff:kind==='switch'?0x79e5ff:0xd8a2ff;
    graphics.fillStyle(0x142238,0.98).fillRoundedRect(-19,-19,38,38,5);
    graphics.lineStyle(2,color).strokeRoundedRect(-19,-19,38,38,5);
    if(kind==='switch'){
      graphics.fillStyle(color).fillCircle(0,0,9);graphics.fillStyle(0xffffff).fillCircle(0,0,3);
    }else{
      graphics.fillStyle(color).fillTriangle(0,-15,-12,0,12,0);
      graphics.fillTriangle(0,15,-12,0,12,0);graphics.lineStyle(2,0xffffff).lineBetween(0,-10,0,10);
    }
    const label=s.add.text(0,side===-1?28:-26,kind==='reactor'?'GRAVITY REACTOR':kind==='switch'?'E: SECURITY '+(side===-1?'↑':'↓'):'REACTOR FRAGMENT',{fontFamily:GAME.FONT,fontSize:'12px',color:'#f2e2ff',stroke:'#0c1528',strokeThickness:4}).setOrigin(0.5,side===-1?0:1);
    view.add([graphics,label]);
    this.objectives.push({id:String(spec.id??type),kind,side,view,label});
    return view;
  }
  private near(o:Objective, distance=36):boolean{
    const p=this.scene.player;
    return Math.abs(p.x-o.view.x)<=distance&&Math.abs(p.body.center.y-o.view.y)<=42;
  }
  interact():boolean{
    if(!this.mission.gravityUnlocked)return false;
    const p=this.scene.player;
    if(p.dead)return false;
    for(const o of this.objectives){
      if(o.kind!=='switch'||!o.view.active||!this.near(o,44)||this.mission.hasSwitch(o.id))continue;
      if(p.gravitySign!==o.side||!p.grounded){
        this.announce('Stand on the '+(o.side===-1?'ceiling':'floor')+' and press E. G reverses gravity.');return true;
      }
      if(!this.mission.activateSwitch(o.id))return true;
      o.label.setText('✓ SECURITY ONLINE').setColor('#9fffd0');o.view.setAlpha(0.8);
      gameState.addScore(100);sfx.play('rescue');
      if(o.id==='l3-ceiling-switch'&&this.gate){
        (this.gate.body as Phaser.Physics.Arcade.StaticBody).enable=false;this.gate.setVisible(false);
        this.gateLabel?.setText('ACCESS OPEN').setColor('#9fffd0');
      }
      this.scene.refreshMission();this.announce(this.scene.fortress?'Security switch activated. Activate all three and rescue Keeper.':'Security switch activated. Find both switches and all three fragments.');
      return true;
    }
    return false;
  }
  update(time:number,delta:number,flip:boolean):void{
    const p=this.scene.player;
    for(const o of this.objectives){
      if(!o.view.active)continue;
      if(o.kind==='reactor'&&this.near(o,36)&&this.mission.activateReactor()){
        p.gravityUnlocked=true;o.view.destroy();sfx.play('gravity');this.scene.cameras.main.flash(300,165,105,255);
        this.scene.refreshMission();this.announce('Gravity Core experiment failed. Vortex has become the anomaly. REACTOR UNSTABLE! G flips gravity — activate the ceiling switch.');
        if(this.scene.showStoryMoment('awakening'))return;
      }
      if(o.kind==='fragment'&&this.mission.gravityUnlocked&&p.gravitySign===o.side&&this.near(o,32)&&this.mission.collectFragment(o.id)){
        o.view.destroy();gameState.addScore(150);sfx.play('rescue');this.scene.refreshMission();
        this.announce('Reactor fragment recovered. '+(this.mission.canExit()?'Escape route unlocked!':'Keep searching.'));
      }
    }
    if(flip){
      if(p.flipGravity(time)){
        sfx.play('gravity');this.scene.cameras.main.flash(130,114,75,210);this.scene.refreshMission();
        const aura=this.scene.add.circle(p.x,p.y,22,0xc7a0ff,0.28).setStrokeStyle(2,0xd5b6ff).setDepth(DEPTH.effects);
        this.scene.tweens.add({targets:aura,scale:2.6,alpha:0,duration:300,onComplete:()=>aura.destroy()});
      }else if(!p.gravityUnlocked)this.announce('Gravity power locked. Reach the reactor first.');
    }
    if(!this.mission.timerRunning)return;
    // 1.9 s safe, 0.9 s warning, 1.0 s active, then repeat.
    for(const l of this.lasers){
      l.clock=(l.clock+delta)%3800;
      const active=l.clock>=2800,warning=l.clock>=1900&&!active;
      l.beam.setFillStyle(active?0xff4f82:warning?0xffd166:0x6e89b0,active?0.92:warning?0.28:0.08);
      l.warning.setText(active?'ACTIVE':warning?'WARNING':'SAFE').setColor(active?'#ff9bb5':warning?'#ffe3a1':'#b5e8ff');
      const r=l.beam,b=p.body;
      if(active&&b.right>r.x-r.width/2&&b.left<r.x+r.width/2&&b.bottom>r.y-r.height/2&&b.top<r.y+r.height/2)this.scene.damagePlayer(r.x);
    }
  }
}
