import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import type { GameScene } from '@/scenes/GameScene';

export class Captive extends Phaser.GameObjects.Container {
  readonly rescueId: string;
  readonly npcName: string;
  rescued = false;
  private cage: Phaser.GameObjects.Graphics;
  private person: Phaser.GameObjects.Sprite;
  private prompt: Phaser.GameObjects.Text;
  constructor(scene: GameScene, x: number, y: number, id: string, name: string, texture: string) {
    super(scene, x, y);
    this.rescueId = id; this.npcName = name;
    scene.add.existing(this);
    this.setDepth(DEPTH.npcs);
    const keeper = texture === 'keeper-custom';
    this.person = scene.add.sprite(0, keeper ? -4 : -3, texture, keeper ? 0 : undefined);
    if (keeper) this.person.play('keeper-idle');
    else this.person.setDisplaySize(34, 34);
    this.cage = scene.add.graphics();
    const g = this.cage;
    g.fillStyle(0x18212d, 0.28).fillRoundedRect(-23,-38,46,54,5);
    g.lineStyle(4,0x202b39).strokeRoundedRect(-23,-38,46,54,5);
    g.lineStyle(2,0xa4aeb8).strokeRoundedRect(-23,-38,46,54,5);
    for (let i=-16;i<=16;i+=8) g.lineBetween(i,-36,i,14);
    g.fillStyle(0xe1b950).fillRoundedRect(10,-12,10,11,2);
    g.fillStyle(0x272c34).fillCircle(15,-7,2);
    this.prompt = scene.add.text(0,-43,'▼ '+name,{fontFamily:GAME.FONT,fontSize:'13px',fontStyle:'bold',color:'#fff4ba',stroke:'#111a24',strokeThickness:4}).setOrigin(0.5,1);
    this.add([this.person,this.cage,this.prompt]);
    scene.captives.push(this);
  }
  near(x:number,y:number):boolean { return !this.rescued && Math.abs(x-this.x)<=44 && Math.abs(y-this.y)<=34; }
  highlight(active:boolean):void {
    if(!this.rescued) this.prompt.setText(active?'E / tap E: rescue '+this.npcName:'▼ '+this.npcName).setColor(active?'#8df7d0':'#fff4ba');
  }
  release():void {
    if(this.rescued)return;
    this.rescued=true;
    this.prompt.setText('✓ SAVED').setColor('#8df7d0');
    if(this.person.texture.key==='keeper-custom')this.person.play('keeper-celebrate');
    this.scene.tweens.add({targets:this.cage,x:27,alpha:0,duration:200});
    this.scene.tweens.add({targets:this.person,alpha:0,y:this.person.y-14,delay:300,duration:350});
    this.scene.time.delayedCall(800,()=>{if(this.active)this.destroy();});
  }
}
