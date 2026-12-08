/** Story-only scripts. All art is local and no cutscene changes mission state. */
export type CutsceneId = 'opening'|'after-1'|'after-2'|'after-3'|'victory'|'weapons'|'awakening'|'titan';
export type Actor = 'hero'|'hero-run'|'hero-sword'|'keeper'|'keeper-work'|'mushroom'|'goblin'|'eye'|'titan'|'titan-fallen'|'mira'|'rowan'|'luma'|'ada'|'bram'|'cora'|'dain'|'elin';
export interface Cast { actor:Actor; x:number; height?:number; facing?:'left'|'right'; y?:number; }
export interface StoryPanel {
  background:1|2|3|4; caption:string; speaker:string; dialogue:string; ms:number;
  cast:Cast[]; mood:'peace'|'danger'|'magic'|'hope'; effect?:'storm'|'fire'|'crystal'|'reactor'|'cage'|'forge'|'shard';
}
export interface Story {title:string; panels:StoryPanel[];}
const hero=(x=245,height=175):Cast=>({actor:'hero',x,height});
const keeper=(x=710):Cast=>({actor:'keeper',x,height:155,facing:'left'});
const panel=(background:StoryPanel['background'],caption:string,speaker:string,dialogue:string,cast:Cast[],mood:StoryPanel['mood'],effect?:StoryPanel['effect'],ms=6500):StoryPanel=>({background,caption,speaker,dialogue,cast,mood,effect,ms});
export const STORIES:Record<CutsceneId,Story>={
 opening:{title:'PROLOGUE — THE RISE OF DARKNESS',panels:[
  panel(1,'MEADOW WORLD • BEFORE THE INVASION','Narrator','For generations, Meadow World knew peace. Keeper and the villagers lived beneath a quiet sky.',[keeper(620),{actor:'mira',x:300},{actor:'rowan',x:435}], 'peace',undefined,6500),
  panel(1,'THE NIGHT EVERYTHING CHANGED','Narrator','Then a purple storm broke over the valley. Monsters poured into the village and dragged its people into cages.',[{actor:'mushroom',x:190,height:155},{actor:'goblin',x:385,height:185},{actor:'mira',x:710}], 'danger','storm',7200),
  panel(1,'THE LAST GUARDIAN','Guardian','Hold on, everyone. I will bring you home. Whatever stands behind this invasion will answer for it.',[{actor:'hero-sword',x:380,height:235},{actor:'mushroom',x:760,height:130,facing:'left'}],'hope',undefined,7200),
  panel(1,'CHAPTER I • THE BEGINNING OF CHAOS','Mission','Rescue Mira, Rowan, Luma and Keeper before time runs out. The fate of the village is in your hands.',[hero(480,215)],'hope',undefined,6000)
 ]},
 'after-1':{title:'INTERLUDE I — KEEPER’S WARNING',panels:[
  panel(1,'FOUR LIVES SAVED','Mira','You came back for all of us! Thank you, Guardian.',[hero(245),{actor:'mira',x:510},{actor:'rowan',x:620},{actor:'luma',x:730}],'hope'),
  panel(1,'A DARKER PURPOSE','Keeper','These creatures are following someone’s orders. Come to my workshop. We have little time.',[hero(),keeper()],'magic','crystal',7500),
  panel(2,'THE CITY OF FLAMES','Keeper','The city is burning. Five people are still trapped. I can upgrade your blade and give you an energy blaster.',[hero(),{actor:'keeper-work',x:680,height:170,facing:'left'}],'danger','forge',8000)
 ]},
 weapons:{title:'EQUIPMENT ACQUIRED',panels:[
  panel(2,'KEEPER’S WORKSHOP','Keeper','The blade is upgraded. Your energy blaster is ready. Use J for the sword, K to fire, and collect energy to recharge.',[{actor:'hero-sword',x:270,height:220},{actor:'keeper-work',x:710,height:170,facing:'left'}],'hope','forge',8000),
  panel(2,'THE CITY GATE IS OPEN','Guardian','Five lives are waiting. I won’t let the flames take them.',[hero(480,210)],'danger','fire',5500)
 ]},
 'after-2':{title:'INTERLUDE II — THE SECRET OF THE CRYSTAL',panels:[
  panel(2,'THE RESCUE IS COMPLETE','Narrator','Ada, Bram, Cora, Dain and Elin escape the burning city. But the elite monster carried something strange.',[hero(190),{actor:'ada',x:370},{actor:'bram',x:480},{actor:'cora',x:590},{actor:'dain',x:700},{actor:'elin',x:810}],'hope','fire',7200),
  panel(2,'THE MYSTERIOUS FRAGMENT','Keeper','This crystal resonates with an ancient Gravity Core. It points to an abandoned underground research facility.',[hero(),keeper()],'magic','crystal',8000),
  panel(3,'A TRANSMISSION FROM THE LAB','Lord Vortex','You have saved a few lives, Guardian. But you cannot save them all.',[hero(225)],'danger','storm',6500)
 ]},
 awakening:{title:'THE GRAVITY AWAKENING',panels:[
  panel(3,'REACTOR LOG • ARCHIVE 07','Research log','Gravity Core experiment failed. Vortex has become the anomaly. The self-destruct sequence has begun.',[],'danger','reactor',7500),
  panel(3,'A POWER AWAKENS','Guardian','The reactor’s energy is inside me. I can reverse my own gravity!',[hero(480,230)],'magic','reactor',6500),
  panel(3,'ESCAPE THE LABORATORY','Mission','Press G to reverse gravity. Use E on the security switches, collect three fragments, and escape before the laboratory collapses.',[hero(480,195)],'magic','crystal',8500)
 ]},
 'after-3':{title:'INTERLUDE III — THE FINAL THREAT',panels:[
  panel(3,'THE REACTOR COLLAPSES','Narrator','With three fragments recovered and the security systems disabled, the Guardian escapes the collapsing laboratory.',[{actor:'hero-run',x:470,height:215}],'danger','reactor',7000),
  panel(4,'KEEPER HAS BEEN TAKEN','Lord Vortex','Keeper is mine. Come to the fortress if you dare.',[{actor:'keeper',x:650,height:160}],'danger','cage',7000),
  panel(4,'THE FINAL RECKONING','Guardian','I am coming for you, Keeper. Vortex, your reign ends tonight.',[{actor:'hero-sword',x:400,height:220}],'magic','storm',7500)
 ]},
 titan:{title:'LORD VORTEX — THE GRAVITY TITAN',panels:[
  panel(4,'THE FINAL CHAMBER','Lord Vortex','You have interfered for the last time. Witness the true power of the Gravity Core!',[hero(180,120)],'danger','reactor',6500),
  panel(4,'THE TITAN RISES','Narrator','Vortex absorbs the Core and transforms into a gigantic Gravity Titan.',[hero(180,90),{actor:'titan',x:650,height:315,facing:'left'}],'magic','storm',6500),
  panel(4,'FINAL BATTLE','Mission','Dodge the marked attack lanes. Strike the glowing chest during recovery with J or K. Use gravity to survive.',[hero(170,90),{actor:'titan',x:650,height:305,facing:'left'}],'danger','crystal',7500)
 ]},
 victory:{title:'EPILOGUE — THE LAST GUARDIAN',panels:[
  panel(4,'THE TITAN FALLS','Narrator','The Gravity Titan falls. The Guardian neutralizes the Core, and its terrible power fades.',[hero(220,150),{actor:'titan-fallen',x:655,height:240,facing:'left'}],'magic','reactor',7500),
  panel(4,'KEEPER IS SAFE','Keeper','You saved me, and everyone else. Meadow World owes you more than it can ever repay.',[hero(),keeper()],'hope',undefined,7000),
  panel(1,'PEACE RETURNS','Narrator','The villages rebuild. The children laugh again. The world remembers its Last Guardian.',[hero(480,220),{actor:'mira',x:145},{actor:'rowan',x:245},{actor:'luma',x:720},{actor:'keeper',x:830,height:135,facing:'left'}],'peace',undefined,7500),
  panel(4,'SOMEWHERE IN THE RUINS','Narrator','Yet deep beneath the fortress, a tiny fragment still glows. The story may not be over.',[],'magic','shard',7500)
 ]}
};
export function afterChapter(levelId:string):CutsceneId|undefined{
 return ({'1-1':'after-1','1-2':'after-2','1-3':'after-3','1-4':'victory'} as Record<string,CutsceneId>)[levelId];
}
