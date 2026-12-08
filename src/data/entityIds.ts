import type { WeaponId } from '@/types';

/**
 * Canonical entity type IDs used in level JSON and the entity registry.
 * Framework-free so both runtime code and the Node level validator share it.
 */
export const ENTITY_TYPES = {
  // Built-in starter types
  coin: 'coin',
  goal: 'goal',
  enemyWalker: 'enemy.walker',
  npcKeeper: 'npc.keeper',
  platformMoving: 'platform.moving',

  // Captives / rescue
  npcCaptive: 'npc.captive',

  // Pickups
  pickupWeapon: 'pickup.weapon',
  pickupEnergy: 'pickup.energy',
  pickupFragment: 'pickup.fragment',
  pickupGravity: 'pickup.gravity',
  pickupCrystal: 'pickup.crystal',

  // Mission interactables & triggers
  switchSecurity: 'switch.security',
  gateLocked: 'gate.locked',
  triggerCity: 'trigger.city',
  coreReactor: 'core.reactor',
  zoneGravity: 'zone.gravity',

  // Hazards
  hazardFire: 'hazard.fire',
  hazardLaser: 'hazard.laser',
  hazardDebris: 'hazard.debris',
  hazardCeilingSpike: 'hazard.ceiling-spike',

  // Enemies
  enemyMushroom: 'enemy.mushroom',
  enemySlime: 'enemy.slime',
  enemyGoblin: 'enemy.goblin',
  enemySkeleton: 'enemy.skeleton',
  enemyFlyingEye: 'enemy.flying-eye',
  enemyBat: 'enemy.bat',
  enemyMimic: 'enemy.mimic',
  enemyEliteSkeleton: 'enemy.elite-skeleton',
  enemyEliteEye: 'enemy.elite-eye',
  enemyWizard: 'enemy.wizard',

  // Boss
  bossVortex: 'boss.vortex',
} as const;

export type EntityType = (typeof ENTITY_TYPES)[keyof typeof ENTITY_TYPES];

export const KNOWN_ENTITY_TYPES: ReadonlySet<string> = new Set(Object.values(ENTITY_TYPES));

export const WEAPON_IDS: readonly WeaponId[] = ['guardian-blade', 'energy-blaster'];
export const KNOWN_WEAPON_IDS: ReadonlySet<string> = new Set(WEAPON_IDS);

export const CAMPAIGN_LEVEL_IDS = ['1-1', '1-2', '1-3', '1-4'] as const;

/** Canonical captive IDs from docs/GAME_DESIGN.md. */
export const CAPTIVE_IDS = {
  l1: ['l1-mira', 'l1-rowan', 'l1-luma', 'l1-keeper'],
  l2: ['l2-ada', 'l2-bram', 'l2-cora', 'l2-dain', 'l2-elin'],
  l4: ['l4-keeper'],
} as const;
