import { registerEntity } from '@/core/Registry';
import { ENTITY_TYPES } from '@/data/entityIds';
import { Captive } from '@/entities/Captive';
import { Coin } from '@/entities/Coin';
import { Goal } from '@/entities/Goal';
import { MovingPlatform } from '@/entities/MovingPlatform';
import { Npc } from '@/entities/Npc';
import { LordVortex } from '@/entities/boss/LordVortex';
import { ENEMY_CONFIGS } from '@/entities/enemies/enemyConfigs';
import { FlyingEnemy } from '@/entities/enemies/FlyingEnemy';
import { GroundEnemy } from '@/entities/enemies/GroundEnemy';
import { Walker } from '@/entities/enemies/Walker';
import { CeilingSpikes } from '@/entities/hazards/CeilingSpikes';
import { FallingDebris } from '@/entities/hazards/FallingDebris';
import { FireHazard } from '@/entities/hazards/FireHazard';
import { LaserHazard } from '@/entities/hazards/LaserHazard';
import {
  CityTrigger,
  GravityZone,
  LockedGate,
  ReactorCore,
  SecuritySwitch,
  type GateRequirement,
} from '@/entities/mechanics/Interactables';
import {
  CrystalPickup,
  EnergyCapsule,
  FragmentPickup,
  GravityPickup,
  WeaponPickup,
} from '@/entities/mechanics/Pickups';
import type { WeaponId } from '@/types';

/* ------------------------------------------------------------ built-ins */

registerEntity(ENTITY_TYPES.coin, (scene, spec) => new Coin(scene, spec.x, spec.y));

registerEntity(ENTITY_TYPES.enemyWalker, (scene, spec) => new Walker(scene, spec.x, spec.y));

registerEntity(ENTITY_TYPES.goal, (scene, spec) => new Goal(scene, spec.x, spec.y));

registerEntity(ENTITY_TYPES.platformMoving, (scene, spec) => {
  return new MovingPlatform(scene, spec.x, spec.y, {
    dx: Number(spec.dx ?? 0),
    dy: Number(spec.dy ?? 0),
    speed: Number(spec.speed ?? 80),
  });
});

registerEntity(ENTITY_TYPES.npcKeeper, (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Keeper'),
    lines: Array.isArray(spec.lines) ? spec.lines.map(String) : [],
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  });
});

/* ----------------------------------------------------- campaign captives */

registerEntity(ENTITY_TYPES.npcCaptive, (scene, spec) => {
  const id = String(spec.id ?? `captive-${Math.round(spec.x)}-${Math.round(spec.y)}`);
  const name = String(spec.name ?? 'Civilian');
  const captive = new Captive(scene, spec.x, spec.y, {
    id,
    name,
    lines: Array.isArray(spec.lines) ? spec.lines.map(String) : [],
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
    isKeeper: Boolean(spec.isKeeper) || id.includes('keeper') || name.toLowerCase() === 'keeper',
  });
  scene.groups.captives.add(captive);
  return captive;
});

/* ----------------------------------------------------- campaign pickups */

registerEntity(ENTITY_TYPES.pickupWeapon, (scene, spec) => {
  const rawId = String(spec.weaponId ?? spec.id ?? 'guardian-blade');
  const weaponId: WeaponId =
    rawId === 'energy-blaster' ? 'energy-blaster' : 'guardian-blade';
  const pickup = new WeaponPickup(scene, spec.x, spec.y, weaponId);
  scene.groups.pickups.add(pickup);
  return pickup;
});

registerEntity(ENTITY_TYPES.pickupEnergy, (scene, spec) => {
  const capsule = new EnergyCapsule(
    scene,
    spec.x,
    spec.y,
    spec.amount !== undefined ? Number(spec.amount) : undefined,
    spec.respawnMs !== undefined ? Number(spec.respawnMs) : 0,
  );
  scene.groups.pickups.add(capsule);
  return capsule;
});

registerEntity(ENTITY_TYPES.pickupFragment, (scene, spec) => {
  const id = String(spec.id ?? `frag-${Math.round(spec.x)}-${Math.round(spec.y)}`);
  const frag = new FragmentPickup(scene, spec.x, spec.y, id);
  scene.groups.pickups.add(frag);
  return frag;
});

registerEntity(ENTITY_TYPES.pickupGravity, (scene, spec) => {
  const orb = new GravityPickup(scene, spec.x, spec.y);
  scene.groups.pickups.add(orb);
  return orb;
});

registerEntity(ENTITY_TYPES.pickupCrystal, (scene, spec) => {
  const gem = new CrystalPickup(scene, spec.x, spec.y);
  scene.groups.pickups.add(gem);
  return gem;
});

/* ------------------------------------------------- switches, gates, core */

registerEntity(ENTITY_TYPES.switchSecurity, (scene, spec) => {
  const id = String(spec.id ?? `switch-${Math.round(spec.x)}-${Math.round(spec.y)}`);
  const sw = new SecuritySwitch(scene, spec.x, spec.y, id);
  scene.groups.switches.add(sw);
  return sw;
});

registerEntity(ENTITY_TYPES.gateLocked, (scene, spec) => {
  const id = String(spec.id ?? `gate-${Math.round(spec.x)}`);
  const req = (spec.requires as GateRequirement | undefined) ?? 'weapons';
  const gate = new LockedGate(
    scene,
    spec.x,
    spec.y,
    id,
    req,
    spec.heightTiles !== undefined ? Number(spec.heightTiles) : 3,
  );
  scene.groups.gates.add(gate);
  return gate;
});

registerEntity(ENTITY_TYPES.triggerCity, (scene, spec) => {
  const trigger = new CityTrigger(
    scene,
    spec.x,
    spec.y,
    spec.heightTiles !== undefined ? Number(spec.heightTiles) : 4,
  );
  scene.groups.triggers.add(trigger);
  return trigger;
});

registerEntity(ENTITY_TYPES.coreReactor, (scene, spec) => {
  const core = new ReactorCore(scene, spec.x, spec.y);
  scene.groups.cores.add(core);
  return core;
});

registerEntity(ENTITY_TYPES.zoneGravity, (scene, spec) => {
  return new GravityZone(
    scene,
    spec.x,
    spec.y,
    spec.width !== undefined ? Number(spec.width) : 4,
    spec.height !== undefined ? Number(spec.height) : 4,
  );
});

/* ----------------------------------------------------- campaign hazards */

registerEntity(ENTITY_TYPES.hazardCeilingSpike, (scene, spec) => {
  return new CeilingSpikes(scene, spec.x, spec.y);
});

registerEntity(ENTITY_TYPES.hazardFire, (scene, spec) => {
  return new FireHazard(scene, spec.x, spec.y, {
    width: spec.width !== undefined ? Number(spec.width) : 1,
    intervalMs: spec.intervalMs !== undefined ? Number(spec.intervalMs) : 0,
  });
});

registerEntity(ENTITY_TYPES.hazardLaser, (scene, spec) => {
  return new LaserHazard(scene, spec.x, spec.y, {
    orientation: spec.orientation === 'vertical' ? 'vertical' : 'horizontal',
    length: spec.length !== undefined ? Number(spec.length) : 4,
    onMs: spec.onMs !== undefined ? Number(spec.onMs) : 1400,
    offMs: spec.offMs !== undefined ? Number(spec.offMs) : 1400,
    warnMs: spec.warnMs !== undefined ? Number(spec.warnMs) : 600,
  });
});

registerEntity(ENTITY_TYPES.hazardDebris, (scene, spec) => {
  return new FallingDebris(scene, spec.x, spec.y, {
    intervalMs: spec.intervalMs !== undefined ? Number(spec.intervalMs) : 2800,
    warnMs: spec.warnMs !== undefined ? Number(spec.warnMs) : 650,
  });
});

/* ----------------------------------------------------- campaign enemies */

for (const config of Object.values(ENEMY_CONFIGS)) {
  registerEntity(config.type, (scene, spec) => {
    const overrides = {
      hp: spec.hp !== undefined ? Number(spec.hp) : undefined,
      speed: spec.speed !== undefined ? Number(spec.speed) : undefined,
      dropsCrystal: Boolean(spec.dropsCrystal),
      rangeX: spec.rangeX !== undefined ? Number(spec.rangeX) : undefined,
    };
    const enemy =
      config.behavior === 'fly'
        ? new FlyingEnemy(scene, spec.x, spec.y, config, overrides)
        : new GroundEnemy(scene, spec.x, spec.y, config, overrides);

    if (enemy.dropsCrystal) {
      enemy.onDefeated = (e) => {
        const safeY = Math.min(e.y, scene.level.heightPx - 64);
        const safeX = Math.max(48, Math.min(e.x, scene.level.widthPx - 48));
        const crystal = new CrystalPickup(scene, safeX, safeY);
        scene.groups.pickups.add(crystal);
        busEmitCrystalDropToast(scene);
      };
    }

    return enemy;
  });
}

function busEmitCrystalDropToast(scene: { events: Phaser.Events.EventEmitter }): void {
  scene.events.emit('crystal:dropped');
}

/* ----------------------------------------------------- campaign boss */

registerEntity(ENTITY_TYPES.bossVortex, (scene, spec) => {
  const tileSize = scene.level.tileSize;
  const boss = new LordVortex(scene, spec.x, spec.y, {
    hp: spec.hp !== undefined ? Number(spec.hp) : undefined,
    arenaLeft: spec.arenaLeft !== undefined ? Number(spec.arenaLeft) * tileSize : undefined,
    arenaRight: spec.arenaRight !== undefined ? Number(spec.arenaRight) * tileSize : undefined,
    arenaTop: spec.arenaTop !== undefined ? Number(spec.arenaTop) * tileSize : undefined,
    arenaBottom: spec.arenaBottom !== undefined ? Number(spec.arenaBottom) * tileSize : undefined,
  });
  scene.setBoss(boss);
  return boss;
});
