import { ENTITY_TYPES, KNOWN_ENTITY_TYPES, KNOWN_WEAPON_IDS } from '../data/entityIds';
import { EMPTY_CHARS, TILE_KINDS, kindForChar } from '../data/legend';
import type { LevelDef, MissionConfig, SpawnSpec, TileKind, TimerStartMode } from '../types';

export interface ValidationResult {
  errors: string[];
  warnings: string[];
}

const MAX_SIZE = 400;
const VALID_TIMER_STARTS: ReadonlySet<string> = new Set<TimerStartMode>([
  'level-start',
  'city-entry',
  'reactor',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function validateUniqueStringIds(
  value: unknown,
  field: string,
  fail: (msg: string) => void,
): string[] {
  if (!Array.isArray(value)) {
    fail(`\`mission.${field}\` must be an array of strings`);
    return [];
  }
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string' || item.trim() === '') {
      fail(`\`mission.${field}\` entries must be non-empty strings`);
      continue;
    }
    if (seen.has(item)) {
      fail(`\`mission.${field}\` contains duplicate id "${item}"`);
      continue;
    }
    seen.add(item);
    out.push(item);
  }
  return out;
}

/**
 * Structural and semantic validation for a level, shared by the CLI
 * (`npm run validate`) and the unit tests.
 *
 * Catches ragged rows, unknown legend chars, spawns inside walls, missing
 * goals, and — when `mission` is present — verifies every required rescue,
 * switch, fragment, weapon, trigger, boss and core ID matches its spawn.
 */
export function validateLevel(raw: unknown, source = '<level>'): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const fail = (message: string) => errors.push(`${source}: ${message}`);
  const warn = (message: string) => warnings.push(`${source}: ${message}`);

  if (!isRecord(raw)) {
    fail('level must be an object');
    return { errors, warnings };
  }

  const level = raw as Partial<LevelDef>;

  if (typeof level.id !== 'string' || level.id.trim() === '') {
    fail('`id` must be a non-empty string');
  }
  if (typeof level.name !== 'string' || level.name.trim() === '') {
    fail('`name` must be a non-empty string');
  }
  if (!isFiniteNumber(level.world)) {
    fail('`world` must be a number');
  }
  if (level.tileSize !== undefined && (!isFiniteNumber(level.tileSize) || level.tileSize <= 0)) {
    fail('`tileSize` must be a positive number when provided');
  }

  // ---- map -------------------------------------------------------------
  if (!Array.isArray(level.map) || level.map.length === 0) {
    fail('`map` must be a non-empty array of strings');
    return { errors, warnings };
  }

  const rows = level.map;
  if (rows.some((row) => typeof row !== 'string')) {
    fail('every entry in `map` must be a string');
    return { errors, warnings };
  }

  const width = rows[0].length;
  const height = rows.length;
  if (width === 0) fail('`map` rows must not be empty');
  if (width > MAX_SIZE || height > MAX_SIZE) fail(`\`map\` is too large (max ${MAX_SIZE})`);
  rows.forEach((row, y) => {
    if (row.length !== width) {
      fail(`map row ${y} is ${row.length} chars, expected ${width} (all rows must match)`);
    }
  });

  // ---- legend ----------------------------------------------------------
  if (!isRecord(level.legend)) {
    fail('`legend` must be an object mapping characters to tile kinds');
  } else {
    for (const [char, kind] of Object.entries(level.legend)) {
      if (char.length !== 1) fail(`legend key "${char}" must be a single character`);
      if (!TILE_KINDS.includes(kind as TileKind)) {
        fail(`legend "${char}" has unknown tile kind "${String(kind)}"`);
      }
    }
  }

  if (!isRecord(level.legend) || !isRecord(level.playerStart)) {
    return { errors, warnings };
  }

  // ---- unknown characters in the map -----------------------------------
  const allowed = new Set([...EMPTY_CHARS, ...Object.keys(level.legend)]);
  const unknown = new Set<string>();
  for (const row of rows) {
    for (const char of row) {
      if (!allowed.has(char)) unknown.add(char);
    }
  }
  unknown.forEach((char) => fail(`map uses "${char}" but the legend does not define it`));

  // ---- spawn -----------------------------------------------------------
  const start = level.playerStart as { x: number; y: number };
  if (!isFiniteNumber(start.x) || !isFiniteNumber(start.y)) {
    fail('`playerStart.x/y` must be numbers');
  } else if (start.x < 0 || start.y < 0 || start.x >= width || start.y >= height) {
    fail('`playerStart` is outside the map');
  } else {
    const startChar = rows[Math.floor(start.y)]?.[Math.floor(start.x)] ?? '.';
    if (kindForChar(level as LevelDef, startChar) === 'solid') {
      fail('`playerStart` is inside a solid tile');
    }
  }

  // ---- objects ---------------------------------------------------------
  const objects = level.objects ?? [];
  const validObjects: SpawnSpec[] = [];
  if (!Array.isArray(objects)) {
    fail('`objects` must be an array when provided');
  } else {
    const goals: SpawnSpec[] = [];
    objects.forEach((object, index) => {
      if (!isRecord(object)) {
        fail(`objects[${index}] must be an object`);
        return;
      }
      if (typeof object.type !== 'string' || object.type.trim() === '') {
        fail(`objects[${index}] needs a string \`type\``);
        return;
      }
      if (!isFiniteNumber(object.x) || !isFiniteNumber(object.y)) {
        fail(`objects[${index}] (${object.type}) needs numeric \`x\` and \`y\``);
        return;
      }
      if (object.x < 0 || object.y < 0 || object.x >= width || object.y >= height) {
        warn(`objects[${index}] (${object.type}) is outside the map`);
      }
      if (!KNOWN_ENTITY_TYPES.has(object.type)) {
        warn(`objects[${index}] has unregistered entity type "${object.type}"`);
      }
      const spec = object as SpawnSpec;
      validObjects.push(spec);
      if (spec.type === ENTITY_TYPES.goal) goals.push(spec);
    });

    if (goals.length === 0) {
      fail('level has no `goal` object — it can never be completed');
    } else if (goals.length > 1) {
      warn(`level has ${goals.length} goals; only the first one matters`);
    }
  }

  // ---- mission (optional campaign metadata) ----------------------------
  if (level.mission !== undefined) {
    if (!isRecord(level.mission)) {
      fail('`mission` must be an object when provided');
    } else {
      validateMission(level.mission as Partial<MissionConfig>, validObjects, fail);
    }
  }

  return { errors, warnings };
}

function validateMission(
  mission: Partial<MissionConfig>,
  objects: SpawnSpec[],
  fail: (message: string) => void,
): void {
  if (
    !isFiniteNumber(mission.chapter) ||
    !Number.isInteger(mission.chapter) ||
    mission.chapter < 1 ||
    mission.chapter > 4
  ) {
    fail('`mission.chapter` must be an integer 1..4');
  }

  if (
    mission.timerSeconds !== undefined &&
    (!isFiniteNumber(mission.timerSeconds) || mission.timerSeconds <= 0)
  ) {
    fail('`mission.timerSeconds` must be a positive number');
  }

  if (mission.timerStart !== undefined && !VALID_TIMER_STARTS.has(mission.timerStart)) {
    fail(
      `\`mission.timerStart\` must be one of: ${[...VALID_TIMER_STARTS].join(', ')}`,
    );
  }

  if (mission.timerStart === 'city-entry') {
    const triggers = objects.filter((o) => o.type === ENTITY_TYPES.triggerCity);
    if (triggers.length === 0) {
      fail('`mission.timerStart` is "city-entry" but level has no `trigger.city` object');
    }
  }

  if (mission.rescueIds !== undefined) {
    const required = validateUniqueStringIds(mission.rescueIds, 'rescueIds', fail);
    const captives = objects.filter((o) => o.type === ENTITY_TYPES.npcCaptive);
    for (const id of required) {
      const matches = captives.filter((c) => c.id === id);
      if (matches.length !== 1) {
        fail(
          `mission rescueId "${id}" must match exactly one \`npc.captive\` spawn (found ${matches.length})`,
        );
      }
    }
  }

  if (mission.switchIds !== undefined) {
    const required = validateUniqueStringIds(mission.switchIds, 'switchIds', fail);
    const switches = objects.filter((o) => o.type === ENTITY_TYPES.switchSecurity);
    for (const id of required) {
      const matches = switches.filter((s) => s.id === id);
      if (matches.length !== 1) {
        fail(
          `mission switchId "${id}" must match exactly one \`switch.security\` spawn (found ${matches.length})`,
        );
      }
    }
  }

  if (mission.fragmentIds !== undefined) {
    const required = validateUniqueStringIds(mission.fragmentIds, 'fragmentIds', fail);
    const fragments = objects.filter((o) => o.type === ENTITY_TYPES.pickupFragment);
    for (const id of required) {
      const matches = fragments.filter((f) => f.id === id);
      if (matches.length !== 1) {
        fail(
          `mission fragmentId "${id}" must match exactly one \`pickup.fragment\` spawn (found ${matches.length})`,
        );
      }
    }
  }

  if (mission.requiredWeaponIds !== undefined) {
    const required = validateUniqueStringIds(mission.requiredWeaponIds, 'requiredWeaponIds', fail);
    const pickups = objects.filter((o) => o.type === ENTITY_TYPES.pickupWeapon);
    for (const weaponId of required) {
      if (!KNOWN_WEAPON_IDS.has(weaponId)) {
        fail(`mission requiredWeaponId "${weaponId}" is not a valid weapon id`);
        continue;
      }
      const matches = pickups.filter((p) => p.weaponId === weaponId || p.id === weaponId);
      if (matches.length !== 1) {
        fail(
          `mission requiredWeaponId "${weaponId}" must match exactly one \`pickup.weapon\` spawn (found ${matches.length})`,
        );
      }
    }
  }

  if (mission.gravityRequired) {
    const gravityPickups = objects.filter((o) => o.type === ENTITY_TYPES.pickupGravity);
    if (gravityPickups.length === 0) {
      fail('`mission.gravityRequired` is true but level has no `pickup.gravity` spawn');
    }
  }

  if (mission.bossRequired) {
    const bosses = objects.filter((o) => o.type === ENTITY_TYPES.bossVortex);
    if (bosses.length !== 1) {
      fail(`\`mission.bossRequired\` requires exactly one \`boss.vortex\` spawn (found ${bosses.length})`);
    }
  }

  if (mission.coreRequired) {
    const cores = objects.filter((o) => o.type === ENTITY_TYPES.coreReactor);
    if (cores.length !== 1) {
      fail(`\`mission.coreRequired\` requires exactly one \`core.reactor\` spawn (found ${cores.length})`);
    }
  }
}

/** Throws if a level is invalid. Convenient at runtime and in tests. */
export function assertValidLevel(raw: unknown, source = '<level>'): void {
  const { errors } = validateLevel(raw, source);
  if (errors.length > 0) {
    throw new Error(`Invalid level:\n${errors.join('\n')}`);
  }
}
