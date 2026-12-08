import Phaser from 'phaser';

// Inspected pose regions in the uploaded 2172 x 724 boss.png. Preserve the
// complete attack effects and use a common torso anchor and foot baseline.
const POSES: ReadonlyArray<readonly [number,number,number,number,number]> = [
 [14,211,258,464,139], [271,215,535,465,410],
 [540,214,798,465,678], [812,193,1081,465,952],
 [1083,251,1353,471,1230], [1356,215,1638,464,1490],
 [1642,221,1887,465,1768], [1890,216,2172,468,2030],
];
export function registerTitanArt(scene:Phaser.Scene):void {
 if(scene.textures.exists('titan-custom'))return;
 const img=scene.textures.get('titan-source').getSourceImage() as HTMLImageElement;
 if(img.width!==2172||img.height!==724)throw new Error('Unexpected Titan source dimensions');
 const width=320,height=280,scale=0.85,foot=260;
 const tex=scene.textures.createCanvas('titan-custom',width*POSES.length,height);
 if(!tex)throw new Error('Cannot allocate Titan atlas');
 tex.context.imageSmoothingEnabled=true;
 POSES.forEach(([l,t,r,b,anchor],i)=>{
   const ctx=tex.context,w=r-l,h=b-t;
   ctx.save();ctx.beginPath();ctx.rect(i*width,0,width,height);ctx.clip();
   ctx.drawImage(img,l,t,w,h,i*width+width/2-(anchor-l)*scale,foot-h*scale,w*scale,h*scale);
   ctx.restore();tex.add(i,0,i*width,0,width,height);
 });
 tex.refresh();
}
