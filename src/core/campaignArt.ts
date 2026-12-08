import Phaser from 'phaser';
import { registerTitanArt } from '@/core/titanArt';

/**
 * Individually measured crop rectangles (left, top, right, bottom, torso X)
 * on the original 2172×724 RGBA artwork. No equal-width slicing. Canvas
 * performs local image cropping and normalization only, not character drawing.
 * Hero frames are 96×64 to fit the slash arc; NPC/enemy frames are 64×64.
 * All frames keep a centered torso and fixed foot line Y=52.
 */
type Crop = readonly [number, number, number, number, number];
const ACTION: Crop[] = [
  [25,246,221,497,154], [1831,254,2166,496,1940],
];
const MOVEMENT: Crop[] = [
  [31,249,264,501,191], [294,257,509,501,447],
  [555,255,764,501,710], [812,259,1073,501,956],
  [1088,274,1309,501,1238], [1350,196,1578,457,1490],
  [1617,244,1845,497,1756], [1883,286,2112,498,2029],
];
const KEEPER: Crop[] = [
  [57,220,225,500,141], [333,218,496,500,416],
  [587,222,803,500,680], [834,222,1070,500,953],
  [1118,234,1306,500,1220], [1386,257,1606,500,1480],
  [1663,223,1886,500,1747], [1931,219,2133,500,2030],
];
const MUSHROOM: Crop[] = [
  [33,230,238,460,135], [298,236,510,458,401],
  [579,238,781,459,679], [843,237,1054,459,945],
  [1125,238,1317,459,1220], [1364,239,1645,459,1465],
  [1656,235,1868,458,1763], [1913,326,2155,461,2031],
];

// Individually inspected pose rectangles; wide frames preserve attack effects.
const GOBLIN: Crop[] = [[0,230,270,508,146],[271,237,520,508,410],[537,235,790,508,680],[799,240,1067,508,945],[1080,239,1340,508,1235],[1343,150,1628,508,1492],[1628,243,1896,508,1776],[1897,315,2172,510,2035]];
const EYE: Crop[] = [[9,244,278,469,159],[280,264,543,480,427],[545,240,817,469,699],[818,248,1087,476,971],[1089,252,1351,482,1240],[1352,245,1644,478,1492],[1645,251,1905,480,1781],[1910,235,2160,484,2050]];
const SIZE = 64;
function normalize(scene: Phaser.Scene,key:string,frames:Array<{source:string;crop:Crop}>,scale:number,width=SIZE):void {
  if(scene.textures.exists(key))return;
  const texture=scene.textures.createCanvas(key,width*frames.length,SIZE);
  if(!texture)throw new Error('Cannot allocate texture '+key);
  const ctx=texture.context;
  ctx.imageSmoothingEnabled=true;
  frames.forEach(({source,crop},index)=>{
    if(!scene.textures.exists(source))throw new Error('Missing committed artwork: '+source);
    const image=scene.textures.get(source).getSourceImage() as HTMLImageElement;
    const [left,top,right,bottom,anchor]=crop;
    if(image.width!==2172||image.height!==724)throw new Error('Unexpected source dimensions: '+source);
    const w=right-left,h=bottom-top;
    ctx.save();ctx.beginPath();ctx.rect(index*width,0,width,SIZE);ctx.clip();
    ctx.drawImage(image,left,top,w,h,index*width+width/2-(anchor-left)*scale,52-h*scale,w*scale,h*scale);
    ctx.restore();
    texture.add(index,0,index*width,0,width,SIZE);
  });
  texture.refresh();
}
export function preloadCampaignArt(scene:Phaser.Scene):void {
  scene.load.image('campaign-bg-4','assets/backgrounds/lvl4.png');
  scene.load.image('titan-source','assets/characters/source/titan.png');
  scene.load.image('campaign-bg-3','assets/backgrounds/lvl3.png');
  scene.load.image('campaign-bg-2','assets/backgrounds/lvl2.png');
  scene.load.image('goblin-source','assets/characters/source/goblin.png');
  scene.load.image('eye-source','assets/characters/source/eye.png');
  for (const name of ['ada','bram','cora','dain','elin']) scene.load.image('civilian-'+name,'assets/characters/civilians/'+name+'.png');
  scene.load.image('campaign-bg-1','assets/backgrounds/lvl1.png');
  scene.load.image('guardian-action-source','assets/characters/source/hero-attack.png');
  scene.load.image('guardian-move-source','assets/characters/source/hero-move.png');
  scene.load.image('keeper-source','assets/characters/source/keeper.png');
  scene.load.image('mushroom-source','assets/characters/source/mushroom.png');
  scene.load.image('civilian-mira','assets/characters/civilians/mira.png');
  scene.load.image('civilian-rowan','assets/characters/civilians/rowan.png');
  scene.load.image('civilian-luma','assets/characters/civilians/luma.png');
}
export function registerCampaignArt(scene:Phaser.Scene):void {
  registerTitanArt(scene);
  const move=(i:number)=>({source:'guardian-move-source',crop:MOVEMENT[i]});
  const idle={source:'guardian-action-source',crop:ACTION[0]};
  // 0 idle, 1–4 run, 5 jump, 6 fall, 7 hurt fallback, 8 rescue, 9 land.
  // 10 = sword slash from the original action sheet (pose 7). Extra width preserves the arc.
  normalize(scene,'guardian',[idle,move(0),move(1),move(2),move(3),move(5),move(6),idle,move(4),move(7),{source:'guardian-action-source',crop:ACTION[1]}],0.17,96);
  normalize(scene,'keeper-custom',KEEPER.map(crop=>({source:'keeper-source',crop})),0.145);
  normalize(scene,'mushroom-custom',MUSHROOM.map(crop=>({source:'mushroom-source',crop})),0.145);
  normalize(scene,'goblin-custom',GOBLIN.map(crop=>({source:'goblin-source',crop})),0.14,96);
  normalize(scene,'eye-custom',EYE.map(crop=>({source:'eye-source',crop})),0.17,96);
  const make=(key:string,texture:string,indices:number[],fps:number,repeat:number)=>{
    if(!scene.anims.exists(key))scene.anims.create({key,frames:indices.map(frame=>({key:texture,frame})),frameRate:fps,repeat});
  };
  make('guardian-slash','guardian',[10],1,0);
  make('guardian-blast','guardian',[8],1,0);
  make('keeper-work','keeper-custom',[4,5],4,-1);
  make('goblin-walk','goblin-custom',[1,2,3,4],8,-1);
  make('eye-hover','eye-custom',[0,1,2,3],8,-1);
  make('guardian-rescue','guardian',[8],1,0);
  make('guardian-land','guardian',[9],1,0);
  make('keeper-idle','keeper-custom',[0,1],3,-1);
  make('keeper-celebrate','keeper-custom',[7],1,0);
  make('mushroom-walk','mushroom-custom',[1,2,3,4],8,-1);
  make('mushroom-defeat','mushroom-custom',[7],1,0);
}
