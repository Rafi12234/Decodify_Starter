import { registerEntity } from '@/core/Registry';
import { Coin } from '@/entities/Coin';
import { Goal } from '@/entities/Goal';
import { MovingPlatform } from '@/entities/MovingPlatform';
import { Npc } from '@/entities/Npc';
import { Walker } from '@/entities/enemies/Walker';
import { Mushroom } from '@/entities/enemies/Mushroom';
import { CityEnemy } from '@/entities/enemies/CityEnemy';
import { Captive } from '@/entities/Captive';

/**
 * ┌──────────────────────────────────────────────────────────────────┐
 * │  YOUR GAME LIVES HERE                                            │
 * └──────────────────────────────────────────────────────────────────┘
 *
 * Every object in a level JSON is created by a factory registered below.
 * `"type": "coin"` in JSON -> the coin factory -> `new Coin(...)`.
 *
 * The built-ins are registered first. Add your own in the PARTICIPANT ZONE.
 *
 * The factory receives pixel coordinates (the level loader has already
 * converted the tile position for you).
 */

/* ------------------------------------------------------------ built-ins */

registerEntity('coin', (scene, spec) => new Coin(scene, spec.x, spec.y));

registerEntity('enemy.walker', (scene, spec) => new Walker(scene, spec.x, spec.y));

registerEntity('goal', (scene, spec) => new Goal(scene, spec.x, spec.y));

registerEntity('platform.moving', (scene, spec) => {
  return new MovingPlatform(scene, spec.x, spec.y, {
    dx: Number(spec.dx ?? 0),
    dy: Number(spec.dy ?? 0),
    speed: Number(spec.speed ?? 80),
  });
});

registerEntity('npc.keeper', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Keeper'),
    lines: Array.isArray(spec.lines) ? spec.lines.map(String) : [],
    // Optional: `"texture": "npc-smith"` in level JSON after preloading
    // `assets/npc-smith.png`. See docs/CHARACTERS.md.
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  });
});

/* ------------------------------------------------- PARTICIPANT ZONE ___ */
registerEntity('enemy.mushroom', (scene, spec) => {
  const ts = scene.level?.tileSize ?? 32;
  const minX = typeof spec.minX === 'number' ? spec.minX * ts + ts / 2 : undefined;
  const maxX = typeof spec.maxX === 'number' ? spec.maxX * ts + ts / 2 : undefined;
  return new Mushroom(scene, spec.x, spec.y, spec.variant === true, minX, maxX);
});
registerEntity('npc.captive', (scene,spec)=>new Captive(scene,spec.x,spec.y,String(spec.id),String(spec.name),String(spec.texture)));

registerEntity('enemy.goblin',(scene,spec)=>new CityEnemy(scene,spec.x,spec.y,false,spec.elite===true));
registerEntity('enemy.flying-eye',(scene,spec)=>new CityEnemy(scene,spec.x,spec.y,true,false));
for (const type of ['pickup.weapon','pickup.energy','pickup.fragment','gate.locked','hazard.fire','hazard.debris','npc.workshop']) {
  registerEntity(type,(scene,spec)=> {
    if (!scene.city) throw new Error('City object outside city stage: '+type);
    return scene.city.spawn(spec);
  });
}
registerEntity('enemy.mutant-bat',(scene,spec)=>new CityEnemy(scene,spec.x,spec.y,true,false,'bat'));
registerEntity('enemy.mimic',(scene,spec)=>new CityEnemy(scene,spec.x,spec.y,false,false,'mimic'));
registerEntity('enemy.enhanced-eye',(scene,spec)=>new CityEnemy(scene,spec.x,spec.y,true,false,'enhanced-eye'));
for(const type of ['pickup.gravity','pickup.lab-fragment','switch.security','gate.lab','hazard.ceiling-spike','hazard.toxic','hazard.laser','lab.log']){
  registerEntity(type,(scene,spec)=>{
    if(!scene.lab)throw new Error('Lab object outside lab stage: '+type);
    return scene.lab.spawn(spec);
  });
}
registerEntity('enemy.elite-guard',(scene,spec)=>new CityEnemy(scene,spec.x,spec.y,false,true,'fortress-guard'));
registerEntity('enemy.elite-eye',(scene,spec)=>new CityEnemy(scene,spec.x,spec.y,true,false,'fortress-eye'));
for(const type of ['gate.fortress','gate.core','boss.vortex','core.reactor']){
  registerEntity(type,(scene,spec)=>{
    if(!scene.fortress)throw new Error('Fortress object outside final stage: '+type);
    return scene.fortress.spawn(spec);
  });
}
// TODO(workshop): register your NPC here (challenge 1).
// TODO(workshop): register your enemy here (challenge 2).
// TODO(workshop): register your collectible here (challenge 6).
//
// One line each. The walkthroughs are in docs/CHALLENGES.md.
//
// Pattern:
//   import { MyThing } from '@/entities/MyThing';
//   registerEntity('my.thing', (scene, spec) => new MyThing(scene, spec.x, spec.y));

/**
 * A second NPC type. Copy this pattern for your own characters.
 *
 *   import { Npc } from '@/entities/Npc';
 *
 *   registerEntity('npc.smith', (scene, spec) =>
 *     new Npc(scene, spec.x, spec.y, {
 *       name: 'Smith',
 *       lines: ['I fix things.', 'Mostly things I broke.'],
 *     }),
 *   );
 *
 * Then in any level JSON:
 *
 *   { "type": "npc.smith", "x": 12, "y": 13 }
 */

/**
 * Your first enemy. Copy `Walker` (src/entities/enemies/Walker.ts) to a new
 * file, change how it moves, then register it here.
 *
 *   import { MySlime } from '@/entities/enemies/MySlime';
 *   registerEntity('enemy.slime', (scene, spec) => new MySlime(scene, spec.x, spec.y));
 */

// Nothing else needed: importing this file runs the registrations.
