import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { bus } from '@/core/EventBus';
import { sfx } from '@/core/sfx';
import type { GameScene } from '@/scenes/GameScene';
import type { SpawnSpec } from '@/types';
import type { Enemy } from '@/entities/Enemy';
import { gameState } from '@/systems/GameState';

type Pickup = {id:string;kind:string;view:Phaser.GameObjects.Container};
type Shot = {view:Phaser.GameObjects.Ellipse;vx:number;ttl:number;hostile:boolean};
type Debris = {x:number;y:number;clock:number;view:Phaser.GameObjects.Rectangle;warning:Phaser.GameObjects.Rectangle};
export class CityStage {
  private pickups: Pickup[]=[];
  private gate?: Phaser.GameObjects.Rectangle;
  private gateText?: Phaser.GameObjects.Text;
  private gateX=0;
  private fire: Phaser.GameObjects.Rectangle[]=[];
  private debris: Debris[]=[];
  private shots: Shot[]=[];
  private blastCooldown=0;
  private crystalReady=false;
  constructor(private scene:GameScene){}
  private get mission(){return this.scene.mission!;}
  private announce(text:string){bus.emit('toast',{text});}
  spawn(spec:SpawnSpec):Phaser.GameObjects.GameObject {
    const s=this.scene,{x,y,type}=spec;
    if(type==='gate.locked'){
      this.gateX=x;
      const height=y+16;
      this.gate=s.add.rectangle(x,height/2,22,height,0x544656,1).setStrokeStyle(3,0xf9ac64).setDepth(DEPTH.tiles+2);
      s.physics.add.existing(this.gate,true);s.level.solids.add(this.gate);
      this.gateText=s.add.text(x-12,418,'GATE: Equip weapons [E]',{fontFamily:GAME.FONT,fontSize:'11px',align:'right',color:'#ffe3a1',backgroundColor:'#0b1220aa',padding:{x:5,y:2}}).setOrigin(1,1).setDepth(DEPTH.npcs);
      return this.gate;
    }
    if(type==='npc.workshop'){
      const room=s.add.container(x,y).setDepth(DEPTH.tiles+2);
      room.add(s.add.rectangle(24,5,80,18,0x805744).setStrokeStyle(2,0xd0a46f));
      room.add(s.add.sprite(0,-4,'keeper-custom').play('keeper-work'));
      room.add(s.add.text(24,-42,"KEEPER'S WORKSHOP",{fontFamily:GAME.FONT,fontSize:'12px',fontStyle:'bold',color:'#ffe2ae',backgroundColor:'#0b1220aa',padding:{x:6,y:2}}).setOrigin(0.5));
      room.add(s.add.text(24,-24,'E: equip  •  J: slash  •  K: fire',{fontFamily:GAME.FONT,fontSize:'10px',color:'#d7e8f9',backgroundColor:'#0b122099',padding:{x:5,y:1}}).setOrigin(0.5));
      return room;
    }
    if(type==='hazard.fire'){
      const flame=s.add.rectangle(x,y+8,Number(spec.width??1)*32,16,0xf05b25,0.9).setStrokeStyle(3,0xffc04e).setDepth(DEPTH.hazards);
      s.tweens.add({targets:flame,alpha:0.55,duration:230,yoyo:true,repeat:-1});
      this.fire.push(flame);return flame;
    }
    if(type==='hazard.debris'){
      const rock=s.add.rectangle(x,120,24,24,0x947b71).setStrokeStyle(2,0xf0b9a1).setDepth(DEPTH.hazards).setVisible(false);
      const warning=s.add.rectangle(x, y-120,30,240,0xff9a42,0.20).setStrokeStyle(2,0xffcc66).setDepth(DEPTH.hazards).setVisible(false);
      this.debris.push({x,y,clock:Number(spec.offset??0),view:rock,warning});return rock;
    }
    const id=String(spec.id??type), view=s.add.container(x,y).setDepth(DEPTH.items+2);
    const g=s.add.graphics();
    const color=type==='pickup.energy'?0x52e4ff:type==='pickup.fragment'?0xbf8bff:0xffd166;
    g.fillStyle(0x121b31,0.95).fillRoundedRect(-17,-18,34,36,5);
    g.lineStyle(2,color).strokeRoundedRect(-17,-18,34,36,5);
    if(id==='guardian-blade'){g.lineStyle(5,0xe7f6ff).lineBetween(-10,11,10,-12);g.lineStyle(4,color).lineBetween(-12,1,-2,12);}
    else if(id==='energy-blaster'){g.fillStyle(0x86d8fc).fillRoundedRect(-11,-7,23,11,2);g.fillRect(-7,3,7,10);}
    else if(type==='pickup.fragment'){g.fillStyle(color).fillTriangle(0,-14,-10,1,10,1);g.fillTriangle(0,14,-10,1,10,1);}
    else {g.fillStyle(color).fillRoundedRect(-7,-12,14,24,3);g.fillStyle(0xffffff).fillRect(-4,-8,8,3);}
    const text=id==='guardian-blade'?'E: Blade':id==='energy-blaster'?'E: Blaster':type==='pickup.fragment'?'Gravity crystal':'E: +25 ENERGY';
    view.add([g,s.add.text(0,-25,text,{fontFamily:GAME.FONT,fontSize:'12px',color:'#fff3bb',stroke:'#111827',strokeThickness:3}).setOrigin(0.5,1)]);
    if(type==='pickup.fragment')view.setVisible(false);
    this.pickups.push({id,kind:type,view});return view;
  }
  eliteDefeated(x:number,y:number){
    if(this.crystalReady)return;
    this.crystalReady=true;
    for(const p of this.pickups)if(p.kind==='pickup.fragment'){
      const targetX=p.view.x,targetY=p.view.y;
      p.view.setPosition(x,y).setVisible(true);
      this.scene.tweens.add({targets:p.view,x:targetX,y:targetY,duration:350,ease:'Sine.easeOut'});
    }
    this.announce('Elite defeated! Its gravity crystal fell at the marked safe platform ahead.');
  }
  private near(x:number,y:number,r=44){const p=this.scene.player;return Math.abs(p.x-x)<r&&Math.abs(p.y-y)<36;}
  interact():boolean{
    for(const p of this.pickups)if(p.view.active&&p.view.visible&&p.kind==='pickup.weapon'&&this.near(p.view.x,p.view.y,48)){
      if(this.mission.collectWeapon(p.id)){
        p.view.destroy();sfx.play('rescue');
        if(this.mission.equipped){
          if(this.gate){(this.gate.body as Phaser.Physics.Arcade.StaticBody).enable=false;this.gate.setVisible(false);}
          this.gateText?.setText('GATE OPEN');
          this.announce('Gate open! Save all 5 civilians in the city.');
          this.scene.showStoryMoment('weapons');
        }else this.announce('Weapon equipped. Collect the other weapon to open the gate.');
        this.scene.refreshMission();return true;
      }
    }
    for(const p of this.pickups)if(p.view.active&&p.view.visible&&p.kind==='pickup.energy'&&this.near(p.view.x,p.view.y,48)){
      if(this.mission.refill(25)){
        p.view.destroy();sfx.play('coin');this.scene.refreshMission();
        this.announce('+25 Blaster Energy');return true;
      }
      this.announce('Blaster energy is full (100/100).');
      return true;
    }
    return false;
  }
  clearShots():void{for(const q of this.shots)q.view.destroy();this.shots=[];}
  enemyShot(x:number,y:number,dir:number){this.makeShot(x+dir*20,y,dir,true);}
  private makeShot(x:number,y:number,dir:number,hostile:boolean){
    const view=this.scene.add.ellipse(x,y,hostile?18:22,hostile?10:7,hostile?0xff68cf:0x63efff).setStrokeStyle(2,0xffffff).setDepth(DEPTH.effects);
    this.shots.push({view,vx:dir*(hostile?220:520),ttl:hostile?1400:650,hostile});
  }
  update(time:number,delta:number,blast:boolean){
    const p=this.scene.player;
    if(p.x>this.gateX+20&&this.mission.enterCity()){
      this.announce('CITY OF FLAMES — 3:30 to save five civilians!');this.scene.refreshMission();
    }
    if(blast&&time>=this.blastCooldown){
      if(this.mission.spendBlast()){
        this.blastCooldown=time+600;this.makeShot(p.x+p.direction*22,p.body.center.y,p.direction,false);p.blastPose(time);sfx.play('blast');this.scene.refreshMission();
      }else this.announce('Blaster not equipped or energy empty. Collect energy capsules.');
    }
    for(const item of this.pickups){
      if(!item.view.active||!item.view.visible||!this.near(item.view.x,item.view.y,28))continue;
      if(item.kind==='pickup.fragment'&&this.crystalReady&&this.mission.collectFragment(item.id)){item.view.destroy();gameState.addScore(150);sfx.play('rescue');this.scene.refreshMission();this.announce('Gravity crystal collected! Head for the exit.');}
    }
    const pb=p.body;
    const intersects=(r:Phaser.GameObjects.Rectangle)=>r.visible&&pb.right>r.x-r.width/2&&pb.left<r.x+r.width/2&&pb.bottom>r.y-r.height/2&&pb.top<r.y+r.height/2;
    if(this.mission.timerRunning)for(const fire of this.fire)if(intersects(fire))this.scene.damagePlayer(fire.x);
    if(this.mission.timerRunning)for(const d of this.debris){
      d.clock=(d.clock+delta)%4200;
      d.warning.setVisible(d.clock>=1700&&d.clock<2600);
      d.view.setVisible(d.clock>=2600&&d.clock<3250);
      if(d.view.visible){d.view.setY(100+(d.clock-2600)/650*(d.y-100));if(intersects(d.view))this.scene.damagePlayer(d.x);}
    }
    for(let i=this.shots.length-1;i>=0;i--){
      const q=this.shots[i],previousX=q.view.x;q.ttl-=delta;q.view.x+=q.vx*Math.min(delta,50)/1000;
      const x=q.view.x,y=q.view.y;
      let hit=q.ttl<=0||this.scene.level.isSolidAt(x,y)||((this.gate?.body as Phaser.Physics.Arcade.StaticBody|undefined)?.enable===true&&Math.abs(x-this.gateX)<15)||this.scene.fortress?.blocksShot(x)===true||x<0||x>this.scene.level.widthPx;
      if(!hit&&q.hostile&&Math.abs(p.x-x)<20&&Math.abs(p.body.center.y-y)<22){this.scene.damagePlayer(x);hit=true;}
      if(!hit&&!q.hostile&&this.scene.fortress?.projectile(previousX,x,y))hit=true;
      if(!hit&&!q.hostile&&this.mission.timerRunning)for(const child of this.scene.groups.enemies.getChildren()){
        const e=child as Enemy;
        if(e.alive&&e.active&&e.body.enable&&x>e.body.left-9&&x<e.body.right+9&&y>e.body.top-6&&y<e.body.bottom+6){this.scene.hitEnemy(e,80,time);hit=true;break;}
      }
      if(hit){q.view.destroy();this.shots.splice(i,1);}
    }
  }
}
