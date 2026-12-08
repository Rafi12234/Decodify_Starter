import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { STORIES, type CutsceneId, type Actor, type StoryPanel } from '@/content/cutscenes';
import { input } from '@/systems/InputManager';
import { save } from '@/systems/SaveManager';
import { sfx } from '@/core/sfx';
import type { RunResult } from '@/types';

export type CutsceneData = {id:CutsceneId; next:'select'|'result'|'resume'; result?:RunResult};
type Art = {key:string;crop?:readonly [number,number,number,number]};
const ART:Record<Actor,Art>={
 hero:{key:'guardian-action-source',crop:[25,246,196,251]},
 'hero-run':{key:'guardian-move-source',crop:[812,259,261,242]},
 'hero-sword':{key:'guardian-action-source',crop:[1831,254,335,242]},
 keeper:{key:'keeper-source',crop:[57,220,168,280]},
 'keeper-work':{key:'keeper-source',crop:[1118,234,188,266]},
 mushroom:{key:'mushroom-source',crop:[33,230,205,230]},
 goblin:{key:'goblin-source',crop:[0,230,270,278]},
 eye:{key:'eye-source',crop:[9,244,269,225]},
 titan:{key:'titan-source',crop:[14,211,244,253]},
 'titan-fallen':{key:'titan-source',crop:[1890,216,282,252]},
 mira:{key:'civilian-mira'},rowan:{key:'civilian-rowan'},luma:{key:'civilian-luma'},
 ada:{key:'civilian-ada'},bram:{key:'civilian-bram'},cora:{key:'civilian-cora'},dain:{key:'civilian-dain'},elin:{key:'civilian-elin'}
};
const PALETTE={peace:0xe7c785,hope:0x78dfd4,danger:0xff825f,magic:0xc692ff};
export class CutsceneScene extends Phaser.Scene {
 private dataIn!:CutsceneData;
 private index=0;
 private closed=false;
 private elapsed=0;
 private panel!:StoryPanel;
 private shot?:Phaser.GameObjects.Container;
 private subtitle!:Phaser.GameObjects.Text;
 private speaker!:Phaser.GameObjects.Text;
 private sceneCaption!:Phaser.GameObjects.Text;
 private count!:Phaser.GameObjects.Text;
 private progress!:Phaser.GameObjects.Rectangle;
 private musicClock=0;
 private note=0;
 constructor(){super(SCENES.CUTSCENE);}
 create(data:CutsceneData):void {
  this.dataIn=data;this.closed=false;this.index=0;this.shot=undefined;this.musicClock=0;this.note=0;
  input.resetForCutscene();
  // Fixed UI above every animated panel, with a dedicated subtitle area.
  this.add.rectangle(0,0,GAME.WIDTH,GAME.HEIGHT,0x090b14).setOrigin(0).setDepth(-100);
  this.add.rectangle(0,0,GAME.WIDTH,60,0x090b14,0.96).setOrigin(0).setDepth(100);
  this.add.rectangle(0,420,GAME.WIDTH,120,0x090b14,0.98).setOrigin(0).setDepth(100);
  this.add.rectangle(30,60,900,1,0xa98bc6,0.6).setOrigin(0).setDepth(101);
  this.add.rectangle(30,420,900,1,0xa98bc6,0.6).setOrigin(0).setDepth(101);
  this.add.text(30,15,STORIES[data.id].title,{fontFamily:GAME.FONT,fontSize:'20px',fontStyle:'bold',color:'#f1e4ff'}).setDepth(102);
  this.count=this.add.text(30,42,'',{fontFamily:GAME.MONO,fontSize:'11px',color:'#a8a4bd'}).setDepth(102);
  this.sceneCaption=this.add.text(32,76,'',{fontFamily:GAME.MONO,fontSize:'13px',color:'#ffffff',backgroundColor:'#0b101bdb',padding:{x:10,y:6}}).setDepth(102);
  this.speaker=this.add.text(36,432,'',{fontFamily:GAME.MONO,fontSize:'14px',color:'#d8b4ff',fontStyle:'bold'}).setDepth(102);
  this.subtitle=this.add.text(36,455,'',{fontFamily:GAME.FONT,fontSize:'20px',color:'#f6f2ff',wordWrap:{width:888},lineSpacing:4}).setDepth(102);
  this.progress=this.add.rectangle(0,537,1,3,0xc49bff).setOrigin(0).setDepth(103);
  this.control(854,15,'SKIP  »',()=>this.finish(),76);
  this.control(735,15,sfx.muted?'SOUND OFF':'SOUND ON',t=>{t.setText(sfx.toggle()?'SOUND OFF':'SOUND ON');},110);
  this.control(842,510,'NEXT  ›',()=>this.advance(),80);
  this.add.text(36,515,'SPACE / ENTER: next     ESC: skip',{fontFamily:GAME.MONO,fontSize:'11px',color:'#a8a4bd'}).setDepth(102);
  const key=(ev:KeyboardEvent)=>{
   if(ev.repeat||this.closed)return;
   if(ev.code==='Escape'){this.finish();}
   else if(ev.code==='Space'||ev.code==='Enter'){this.advance();}
  };
  this.input.keyboard?.on('keydown',key);
  this.events.once('shutdown',()=>{
   this.input.keyboard?.off('keydown',key);input.resetForCutscene();this.closed=true;this.shot=undefined;
  });
  this.showPanel();
 }
 private control(x:number,y:number,label:string,action:(t:Phaser.GameObjects.Text)=>void,width:number):void{
  const bg=this.add.rectangle(x,y,width,30,0x2a2641,1).setOrigin(0).setStrokeStyle(1,0x9180ad).setDepth(102).setInteractive({useHandCursor:true});
  const t=this.add.text(x+width/2,y+15,label,{fontFamily:GAME.MONO,fontSize:'12px',color:'#f3eaff'}).setOrigin(0.5).setDepth(103);
  bg.on('pointerover',()=>bg.setFillStyle(0x4e3e6b));
  bg.on('pointerout',()=>bg.setFillStyle(0x2a2641));
  bg.on('pointerdown',()=>{if(!this.closed)action(t);});
 }
 private showPanel():void{
  if(this.shot){this.tweens.killTweensOf(this.shot);for(const child of this.shot.list)this.tweens.killTweensOf(child);this.shot.destroy(true);}
  this.panel=STORIES[this.dataIn.id].panels[this.index];this.elapsed=0;
  const p=this.panel, color=PALETTE[p.mood];
  const shot=this.add.container(0,0).setDepth(0);this.shot=shot;
  const bg=this.add.image(480,245,'campaign-bg-'+p.background);
  const scale=Math.max(960/bg.width,540/bg.height)*1.08;
  bg.setScale(scale);shot.add(bg);
  this.tweens.add({targets:bg,scale:scale*1.075,x:460,duration:p.ms,ease:'Sine.easeInOut'});
  shot.add(this.add.rectangle(0,60,960,360,p.mood==='danger'?0x301127:0x10152c,p.mood==='peace'?0.13:0.28).setOrigin(0));
  // Ground shadow and high-resolution cropped character poses, not demo sprites.
  for(const c of p.cast){
   const a=ART[c.actor], texture=this.textures.get(a.key);
   const name='cinematic-'+c.actor;
   if(a.crop&&!texture.has(name))texture.add(name,0,...a.crop);
   const im=this.add.image(c.x,c.y??395,a.key,a.crop?name:undefined).setOrigin(0.5,1);
   const height=c.height??112;im.setScale(height/im.height).setFlipX(c.facing==='left');
   shot.add(this.add.ellipse(c.x,397,Math.min(150,im.displayWidth*0.75),15,0x090b14,0.44));
   shot.add(im);
   const target=im.y-(p.effect==='reactor'&&c.actor==='hero'?25:5);
   this.tweens.add({targets:im,y:target,duration:1100,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
  }
  this.effects(shot,p,color);
  this.sceneCaption.setText(p.caption);
  this.speaker.setText(p.speaker.toUpperCase()).setColor('#'+color.toString(16).padStart(6,'0'));
  this.subtitle.setText('');
  this.count.setText('SCENE '+(this.index+1)+' / '+STORIES[this.dataIn.id].panels.length);
  this.cameras.main.fadeIn(260,8,9,15);
  if(p.mood==='danger')sfx.play('gravity');
  else if(p.mood==='hope')sfx.play('rescue');
 }
 private effects(shot:Phaser.GameObjects.Container,p:StoryPanel,color:number):void{
  if(p.effect==='crystal'||p.effect==='reactor'||p.effect==='shard'||p.effect==='forge'){
   const x=p.effect==='shard'?480:p.effect==='forge'?490:480,y=p.effect==='shard'?350:252;
   const glow=this.add.circle(x,y,p.effect==='reactor'?76:37,color,0.21);shot.add(glow);
   const diamond=this.add.graphics();diamond.fillStyle(color,0.9);diamond.fillTriangle(x,y-25,x-15,y,x+15,y);diamond.fillTriangle(x,y+25,x-15,y,x+15,y);diamond.lineStyle(2,0xffffff,0.85);diamond.lineBetween(x,y-19,x,y+18);shot.add(diamond);
   this.tweens.add({targets:glow,alpha:0.07,scale:1.7,duration:950,yoyo:true,repeat:-1});
  }
  if(p.effect==='forge'){
   const g=this.add.graphics();g.fillStyle(0x4b332c,0.94).fillRoundedRect(394,308,172,62,5);
   g.lineStyle(3,0xcf9a62).strokeRoundedRect(394,308,172,62,5);
   g.lineStyle(8,0xcff4ff).lineBetween(416,334,470,313);g.lineStyle(5,0xf2c374).lineBetween(427,318,439,342);
   g.fillStyle(0x6cbbf2).fillRoundedRect(494,317,48,15,3);g.fillRect(501,331,10,13);shot.add(g);
  }
  if(p.speaker==='Lord Vortex'&&!p.cast.some(c=>c.actor==='titan')){
   const ring=this.add.circle(480,230,64,0x452069,0.7).setStrokeStyle(3,0xd2a0ff);shot.add(ring);
   const sigil=this.add.text(480,230,'V',{fontFamily:GAME.FONT,fontSize:'54px',fontStyle:'bold',color:'#e5c6ff'}).setOrigin(0.5);shot.add(sigil);
   this.tweens.add({targets:ring,alpha:0.45,scale:1.12,duration:800,yoyo:true,repeat:-1});
  }
  if(p.effect==='cage'){
   const cage=this.add.graphics();cage.lineStyle(5,0xa9a8bc,0.9);cage.strokeRect(570,216,160,182);
   for(let x=590;x<730;x+=23)cage.lineBetween(x,216,x,398);shot.add(cage);
  }
  if(p.effect==='storm'){
   const bolt=this.add.graphics();bolt.lineStyle(4,0xdbbbff,0.85);bolt.beginPath();bolt.moveTo(755,65);bolt.lineTo(697,150);bolt.lineTo(740,144);bolt.lineTo(660,260);bolt.strokePath();bolt.setAlpha(0.1);shot.add(bolt);
   this.tweens.add({targets:bolt,alpha:0.9,duration:110,yoyo:true,repeat:-1,repeatDelay:2100});
  }
  for(let i=0;i<24;i++){
   const x=(i*137+53)%960,y=85+(i*73)%305;
   const dot=this.add.circle(x,y,1.2+i%3*0.7,p.effect==='fire'?0xffab52:color,0.25+i%3*0.13);shot.add(dot);
   this.tweens.add({targets:dot,y:y-(p.effect==='fire'?65:25),alpha:0,duration:1300+i*90,yoyo:true,repeat:-1,delay:i*45});
  }
 }
 override update(_time:number,delta:number):void{
  if(this.closed)return;
  this.elapsed+=delta;
  const n=Math.floor(this.elapsed/21);
  const text=this.panel.dialogue.slice(0,n);
  if(this.subtitle.text!==text)this.subtitle.setText(text);
  this.progress.setDisplaySize(Math.max(1,960*Math.min(1,this.elapsed/this.panel.ms)),3);
  this.musicClock+=delta;
  if(this.musicClock>=650){this.musicClock%=650;sfx.storyNote(this.panel.mood,this.note++);}
  if(this.elapsed>=this.panel.ms)this.advance(true);
 }
 private advance(auto=false):void{
  if(this.closed)return;
  if(!auto&&this.elapsed<this.panel.dialogue.length*21){this.elapsed=this.panel.dialogue.length*21;this.subtitle.setText(this.panel.dialogue);return;}
  if(this.index+1>=STORIES[this.dataIn.id].panels.length){this.finish();return;}
  this.index++;this.showPanel();
 }
 private finish():void{
  if(this.closed)return;this.closed=true;
  save.markCutsceneSeen(this.dataIn.id);input.resetForCutscene();
  if(this.dataIn.next==='resume'){
   this.scene.resume(SCENES.GAME);this.scene.resume(SCENES.HUD);
   this.scene.stop();
  }else if(this.dataIn.next==='result'&&this.dataIn.result){
   this.scene.start(SCENES.RESULT,this.dataIn.result);
  }else this.scene.start(SCENES.LEVEL_SELECT);
 }
}
