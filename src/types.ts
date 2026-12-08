/**
 * Shared, framework-free types.
 *
 * Everything here is data only. Nothing in this file imports Phaser, which is
 * why the level validator and the unit tests can use it in plain Node.
 */

/** The kinds of tile the level loader understands. */
export type TileKind = 'solid' | 'oneway' | 'spike' | 'spring';

/** A point in **tile** units (fractional values are allowed). */
export interface TilePoint {
  x: number;
  y: number;
}

/**
 * One thing to place in a level. `type` is looked up in the entity registry,
 * so participants add new object types without touching the loader.
 */
export interface SpawnSpec {
  type: string;
  x: number;
  y: number;
  id?: string;
  [key: string]: unknown;
}

/** Collectibles / weapons unlocked in Chapter 2 and persisted into Chapters 3–4. */
export type WeaponId = 'guardian-blade' | 'energy-blaster';

/** Signed vertical gravity direction: +1 = normal (down), -1 = inverted (up). */
export type GravityDirection = 1 | -1;

/** When a level's mission countdown starts ticking. */
export type TimerStartMode = 'level-start' | 'city-entry' | 'reactor';

/** Animation priority states for the Guardian (highest to lowest). */
export type PlayerAnimState =
  | 'death'
  | 'hurt'
  | 'attack'
  | 'interact'
  | 'land'
  | 'jump'
  | 'fall'
  | 'run'
  | 'idle';

/** Boss battle phases (derived from HP thresholds 100-66%, 66-33%, 33-0%). */
export type BossPhase = 1 | 2 | 3;

/** Boss controller states. */
export type BossState = 'idle' | 'intro' | 'telegraph' | 'attack' | 'recover' | 'defeated';

/** Campaign mission configuration embedded in a level JSON. Optional for legacy maps. */
export interface MissionConfig {
  /** Campaign chapter number (1..4). */
  chapter: 1 | 2 | 3 | 4;
  /** Optional subtitle/title shown in HUD. */
  title?: string;
  /** Rescue/escape timer in seconds. Omit if untimed. */
  timerSeconds?: number;
  /** When the timer begins ticking. Defaults to `'level-start'`. */
  timerStart?: TimerStartMode;
  /** Stable captive IDs that must be rescued before the exit unlocks. */
  rescueIds?: string[];
  /** Stable security switch IDs that must be activated. */
  switchIds?: string[];
  /** Stable reactor fragment IDs that must be collected. */
  fragmentIds?: string[];
  /** Weapons that must be picked up (e.g. Chapter 2 workshop gate). */
  requiredWeaponIds?: WeaponId[];
  /** Whether the Gravity Crystal drop must be collected (Chapter 2). */
  crystalRequired?: boolean;
  /** Whether the Gravity Awakening pickup must be collected (Chapter 3). */
  gravityRequired?: boolean;
  /** Whether Lord Vortex (Gravity Titan) must be defeated (Chapter 4). */
  bossRequired?: boolean;
  /** Whether the Gravity Core must be neutralized after boss defeat (Chapter 4). */
  coreRequired?: boolean;
  /** Short skippable story intro lines shown on chapter start. */
  introLines?: string[];
  /** Short skippable story outro lines shown on chapter completion. */
  outroLines?: string[];
}

/**
 * A level is plain JSON: a rectangular ASCII map plus a list of objects.
 * See docs/LEVEL_FORMAT.md for a guided tour.
 */
export interface LevelDef {
  id: string;
  world: number;
  name: string;
  /** Visual theme. Defaults to `meadow`. */
  theme?: ThemeName;
  /** Optional static background key (e.g. `bg-lvl1`..`bg-lvl4`). */
  background?: string;
  /** Optional override; defaults to GAME.TILE_SIZE (32). */
  tileSize?: number;
  /** Where the player appears, in tile units. */
  playerStart: TilePoint;
  /** Maps single characters in `map` to a tile kind. Unlisted chars are empty. */
  legend: Record<string, TileKind>;
  /** Equal-length rows of characters. */
  map: string[];
  /** Enemies, coins, NPCs, the goal, platforms… */
  objects?: SpawnSpec[];
  /** Short line shown when the level starts. */
  hint?: string;
  /** Optional campaign mission objectives and timer config. */
  mission?: MissionConfig;
}

export type ThemeName = 'meadow' | 'cave' | 'dusk';

/** Theme colours + which tile textures to draw. */
export interface Theme {
  sky: number;
  hillFar: number;
  hillNear: number;
  cloud: number;
  accent: number;
}

/** Immutable snapshot of current mission progress for HUD & AI hints. */
export interface MissionSnapshot {
  levelId: string;
  chapter: number;
  title: string;
  timerMs: number;
  timerActive: boolean;
  timerExpired: boolean;
  rescued: string[];
  requiredRescues: string[];
  switches: string[];
  requiredSwitches: string[];
  fragments: string[];
  requiredFragments: string[];
  weapons: WeaponId[];
  requiredWeapons: WeaponId[];
  crystalCollected: boolean;
  crystalRequired: boolean;
  gravityUnlocked: boolean;
  gravityRequired: boolean;
  bossDefeated: boolean;
  bossRequired: boolean;
  coreNeutralized: boolean;
  coreRequired: boolean;
  exitUnlocked: boolean;
  objectiveText: string;
}

/** Payloads for the global event bus. Add your own events here. */
export interface GameEvents {
  'coins:changed': { coins: number };
  'lives:changed': { lives: number };
  'score:changed': { score: number };
  'level:started': {
    levelId: string;
    name: string;
    hint?: string;
    lives: number;
    coins: number;
    score: number;
    mission?: MissionSnapshot;
  };
  'level:complete': { levelId: string; coins: number; score: number; lives: number };
  'game:over': { levelId: string; coins: number; score: number };
  toast: { text: string };
  'tuning:changed': { key: string; value: number };

  /* ---- Campaign mission, rescue, combat, gravity & boss events ---- */
  'mission:updated': MissionSnapshot;
  'mission:timer': { remainingMs: number; active: boolean; expired: boolean };
  'mission:exit-locked': { missing: string[]; message: string };

  'rescue:completed': {
    id: string;
    name: string;
    x: number;
    y: number;
    rescuedCount: number;
    totalCount: number;
    points: number;
  };
  'weapon:collected': { weaponId: WeaponId; allCollected: boolean };
  'weapon:attack': { weaponId: WeaponId; x: number; y: number; direction: 1 | -1 };
  'energy:changed': { energy: number; maxEnergy: number };

  'gravity:unlocked': { levelId: string };
  'gravity:switched': {
    direction: GravityDirection;
    x: number;
    y: number;
    cooldownMs: number;
  };

  'switch:activated': { id: string; activatedCount: number; totalCount: number };
  'fragment:collected': {
    id: string;
    collectedCount: number;
    totalCount: number;
    points: number;
  };
  'crystal:collected': { x: number; y: number };
  'gate:opened': { id: string; x: number; y: number };

  'player:damaged': { x: number; y: number; lives: number; cause: string };
  'player:jumped': { x: number; y: number; gravity: GravityDirection };

  'enemy:damaged': { type: string; x: number; y: number; hp: number; maxHp: number };
  'enemy:defeated': {
    type: string;
    x: number;
    y: number;
    points: number;
    isElite?: boolean;
  };

  'boss:started': { name: string; hp: number; maxHp: number; phase: BossPhase };
  'boss:hp': {
    name: string;
    hp: number;
    maxHp: number;
    phase: BossPhase;
    vulnerable: boolean;
  };
  'boss:attack': {
    attack: 'slam' | 'beam' | 'polarity';
    phase: BossPhase;
    warning: string;
  };
  'boss:defeated': { name: string; x: number; y: number; points: number };
  'core:neutralized': { x: number; y: number };

  'dialogue:show': {
    speaker: string;
    lines: string[];
    portraitKey?: string;
    skippable?: boolean;
  };
  'dialogue:hide': Record<string, never>;
  'hint:requested': {
    chapter: number;
    objective: string;
    lastFailure?: string;
    auto: boolean;
  };
  'hint:show': { text: string; source: 'fallback' | 'ai' };
  'audio:mute-changed': { muted: boolean };
}

/** Result handed to the ResultScene. */
export interface RunResult {
  outcome: 'complete' | 'gameover';
  levelId: string;
  coins: number;
  score: number;
  lives: number;
  /** True when Chapter 4 (final boss + core) is cleared. */
  ending?: boolean;
}
