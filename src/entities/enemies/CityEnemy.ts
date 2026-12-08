import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';
import { DEPTH, GAME } from '@/config/game';
import type Phaser from 'phaser';

export class CityEnemy extends Enemy {
  readonly maxHp: number;
  hp: number;
  private dir = -1;
  private homeX: number;
  private homeY: number;
  private nextAttack = 0;
  private attackAt = 0;
  private recoverUntil = 0;
  private hurtUntil = 0;
  private label: Phaser.GameObjects.Text;
  private awakened=false;
  constructor(scene: GameScene,x:number,y:number,readonly flying:boolean,readonly elite:boolean,readonly mutation: 'bat'|'mimic'|'enhanced-eye'|'fortress-guard'|'fortress-eye'|undefined=undefined) {
    super(scene,x,y,flying?'eye-custom':'goblin-custom',0);
    this.homeX=x; this.homeY=y; this.maxHp=mutation==='fortress-guard'?240:mutation==='fortress-eye'?220:mutation==='mimic'?180:mutation==='enhanced-eye'?160:mutation==='bat'?120:elite?180:flying?100:120; this.hp=this.maxHp;
    this.points=elite?150:100; this.speed=mutation==='fortress-guard'?100:mutation==='fortress-eye'?95:mutation==='bat'?115:mutation==='enhanced-eye'?82:mutation==='mimic'?96:flying?65:76;
    scene.groups.enemies.add(this);
    this.body.setSize(flying?27:24,flying?27:34);
    this.body.setOffset(flying?35:36,flying?22:18);
    if(flying)this.body.setAllowGravity(false);
    this.restoreTint();
    this.play(flying?'eye-hover':'goblin-walk');
    this.label=scene.add.text(x,y-40,'',{fontFamily:GAME.MONO,fontSize:'11px',color:'#fff0b5',stroke:'#151020',strokeThickness:3}).setOrigin(0.5).setDepth(DEPTH.enemies+1);
    this.once('destroy',()=>this.label.destroy());
  }
  private restoreTint():void {
    this.clearTint();
    if(this.mutation==='fortress-guard')this.setTint(0xc193ff);
    else if(this.mutation==='fortress-eye')this.setTint(0xff8fba);
    else if(this.mutation==='bat')this.setTint(0x9b9dff);
    else if(this.mutation==='mimic')this.setTint(0x72d9bd);
    else if(this.mutation==='enhanced-eye'||this.elite)this.setTint(0xd1a8ff);
  }
  damage(amount:number,time:number):boolean {
    if(!this.alive)return false;
    this.hp=Math.max(0,this.hp-amount);
    if(this.hp===0){this.kill();return true;}
    this.attackAt=0; this.recoverUntil=time+180; this.hurtUntil=time+180;
    this.setVelocityX(0);this.anims.stop();this.setFrame(6);this.setTint(0xffc0a0);
    return false;
  }
  protected tick(time:number,_delta:number):void {
    const scene=this.scene as GameScene;
    this.label.setPosition(this.x,this.y-40).setText((this.mutation==='fortress-guard'?'ELITE GUARD ':this.mutation==='fortress-eye'?'ELITE EYE ':this.mutation==='bat'?'MUTANT BAT ':this.mutation==='mimic'?'MIMIC ':this.mutation==='enhanced-eye'?'ENHANCED EYE ':this.elite?'◆ ELITE ':'')+this.hp+'/'+this.maxHp);
    const p=scene.player;
    if(!p||!scene.mission?.timerRunning){this.setVelocity(0,0);return;}
    if(time<this.hurtUntil)return;
    if(this.hurtUntil){this.hurtUntil=0;this.restoreTint();}
    const dx=p.x-this.x,dy=p.body.center.y-this.body.center.y;
    if(this.mutation==='mimic'&&!this.awakened){
      if(Math.abs(dx)>110||Math.abs(dy)>65){this.setVelocityX(0);this.anims.stop();this.setFrame(0);return;}
      this.awakened=true;this.nextAttack=time+250;
    }
    if(this.attackAt){
      this.setVelocity(0,0);
      if(time<this.attackAt)return;
      this.attackAt=0;this.recoverUntil=time+330;this.anims.stop();this.setFrame(5);this.restoreTint();
      if(this.flying){scene.city?.enemyShot(this.x,this.body.center.y,this.dir);if(this.mutation==='enhanced-eye'||this.mutation==='fortress-eye')scene.city?.enemyShot(this.x,this.body.center.y+18,this.dir);}
      else if(Math.abs(dx)<54&&Math.abs(dy)<38&&dx*this.dir>=0)scene.damagePlayer(this.x);
      return;
    }
    if(time<this.recoverUntil)return;
    if(!p.dead&&Math.abs(dx)<(this.flying?220:66)&&Math.abs(dy)<(this.flying?52:40)&&time>=this.nextAttack){
      this.dir=dx<0?-1:1;this.setFlipX(this.dir<0);this.setVelocity(0,0);
      this.anims.stop();this.setFrame(this.flying?4:0);this.setTint(0xffd166);
      this.attackAt=time+650;this.nextAttack=time+2100;return;
    }
    if(this.body.blocked.left)this.dir=1;
    else if(this.body.blocked.right)this.dir=-1;
    else if(Math.abs(this.x-this.homeX)>96)this.dir=this.x>this.homeX?-1:1;
    else if(!this.flying&&this.body.blocked.down&&!scene.level.isSolidAt(this.x+this.dir*19,this.body.bottom+4))this.dir*=-1;
    this.setVelocityX(this.dir*this.speed);this.setFlipX(this.dir<0);
    if(this.flying){const dive=this.mutation==='bat'&&Math.abs(dx)<150?PhaserClamp(dy,-70,70):0;this.setVelocityY((this.homeY+dive+Math.sin(time/420)*12-this.y)*4);}
    this.play(this.flying?'eye-hover':'goblin-walk',true);
    // Mandatory elite must not vanish into a pit.
    if(this.y>scene.level.heightPx+50)this.body.reset(this.homeX,this.homeY);
  }
  override kill():void {
    if(!this.alive)return;
    this.alive=false;this.body.setVelocity(0,0);this.body.enable=false;
    this.anims.stop();this.setFrame(7);this.label.setVisible(false);
    this.scene.tweens.add({targets:this,alpha:0,delay:120,duration:260,onComplete:()=>this.destroy()});
  }
}

function PhaserClamp(value:number,min:number,max:number):number{return Math.min(max,Math.max(min,value));}
