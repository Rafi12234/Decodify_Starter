import { EMPTY_CHARS, TILE_KINDS, kindForChar } from '../data/legend';
import type { LevelDef, SpawnSpec, TileKind } from '../types';

export interface ValidationResult {
  errors: string[];
  warnings: string[];
}

const MAX_SIZE = 400;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Structural validation for a level, shared by the CLI (`npm run validate`)
 * and the unit tests.
 *
 * The goal is to catch the mistakes that actually happen when authoring maps:
 * ragged rows, an unknown legend character, a spawn inside a wall, or a level
 * with no goal.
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
      if (object.type === 'goal') goals.push(object as SpawnSpec);
    });

    if (level.mission !== undefined) {
      const m = level.mission;
      if (!isRecord(m) || !isFiniteNumber(m.timerSeconds) || m.timerSeconds <= 0 ||
          (m.timerStart !== 'level-start' && m.timerStart !== 'city-entry' && m.timerStart !== 'reactor' && m.timerStart !== 'fortress') || !Array.isArray(m.rescueIds) ||
          (m.timerStart !== 'reactor' && m.rescueIds.length === 0) || m.rescueIds.some(id => typeof id !== 'string' || !id.trim())) {
        fail('mission needs positive timerSeconds, supported timerStart and nonempty rescueIds');
      } else {
        const ids = new Set(m.rescueIds);
        if (ids.size !== m.rescueIds.length) fail('mission rescueIds must be unique');
        const captives = objects.filter(o => isRecord(o) && o.type === 'npc.captive');
        for (const id of ids) {
          if (captives.filter(o => o.id === id).length !== 1) fail('mission rescue ID ' + id + ' must have exactly one captive');
        }
        for (const c of captives) {
          if (typeof c.id !== 'string' || !ids.has(c.id)) fail('unexpected captive ID ' + String(c.id));
          if (typeof c.name !== 'string' || typeof c.texture !== 'string') fail('captive needs name and texture');
          if (!isFiniteNumber(c.x) || !isFiniteNumber(c.y) || c.x < 0 || c.y < 0 || c.x >= width || c.y >= height) fail('captive is outside the map');
          else if (kindForChar(level as LevelDef, rows[Math.floor(c.y)]?.[Math.floor(c.x)] ?? '.') === 'solid') fail('captive is inside solid tile');
        }
        if (m.timerStart === 'city-entry') {
          for (const [key, type] of [['requiredWeaponIds','pickup.weapon'], ['fragmentIds','pickup.fragment']] as const) {
            const expected = m[key];
            if (!Array.isArray(expected) || expected.length === 0 || new Set(expected).size !== expected.length ||
                expected.some(id => typeof id !== 'string' || objects.filter(o => o.type === type && o.id === id).length !== 1)) fail('invalid city mission ' + key);
          }
          if (!Array.isArray(m.requiredWeaponIds) || !m.requiredWeaponIds.includes('guardian-blade') || !m.requiredWeaponIds.includes('energy-blaster')) fail('city requires both workshop weapons');
          if (objects.filter(o => o.type === 'gate.locked').length !== 1) fail('city requires one workshop gate');
          if (objects.filter(o => o.type === 'enemy.goblin' && o.elite === true).length !== 1) fail('city requires one crystal elite');
        }
        if (m.timerStart === 'reactor') {
          if (!Array.isArray(m.requiredWeaponIds) || !m.requiredWeaponIds.includes('guardian-blade') || !m.requiredWeaponIds.includes('energy-blaster')) fail('lab inherits both weapons');
          if (objects.filter(o => o.type === 'pickup.gravity').length !== 1) fail('lab needs one reactor');
          for (const [key,type,count] of [['fragmentIds','pickup.lab-fragment',3],['switchIds','switch.security',2]] as const) {
            const expected = m[key];
            if (!Array.isArray(expected) || expected.length !== count || new Set(expected).size !== count ||
                expected.some(id => typeof id !== 'string' || objects.filter(o => o.type === type && o.id === id).length !== 1)) fail('invalid lab mission '+key);
          }
          if (rows.some(row => row.includes('='))) fail('lab inversion routes require two-sided solids, not one-way platforms');
          if (objects.some(o => o.type === 'platform.moving')) fail('lab inversion routes cannot use starter moving platforms');
        }
        if (m.timerStart === 'fortress') {
          if (!Array.isArray(m.requiredWeaponIds) || !m.requiredWeaponIds.includes('guardian-blade') || !m.requiredWeaponIds.includes('energy-blaster')) fail('fortress inherits weapons');
          if (m.rescueIds.length !== 1 || m.rescueIds[0] !== 'l4-keeper') fail('fortress requires Keeper');
          if (!Array.isArray(m.switchIds) || m.switchIds.length !== 3 || new Set(m.switchIds).size !== 3 ||
              m.switchIds.some(id => typeof id !== 'string' || objects.filter(o => o.type === 'switch.security' && o.id === id).length !== 1)) fail('fortress requires three unique switches');
          for (const type of ['boss.vortex','core.reactor','gate.fortress','gate.core']) if (objects.filter(o => o.type === type).length !== 1) fail('fortress requires one '+type);
          if (rows.some(row => row.includes('=')) || objects.some(o => o.type === 'platform.moving')) fail('fortress inversion requires two-sided solids');
        }
        if (goals.length !== 1) fail('mission level must have exactly one goal');
      }
    }

    if (goals.length === 0) {
      fail('level has no `goal` object — it can never be completed');
    } else if (goals.length > 1) {
      warn(`level has ${goals.length} goals; only the first one matters`);
    }
  }

  return { errors, warnings };
}

/** Throws if a level is invalid. Convenient at runtime and in tests. */
export function assertValidLevel(raw: unknown, source = '<level>'): void {
  const { errors } = validateLevel(raw, source);
  if (errors.length > 0) {
    throw new Error(`Invalid level:\n${errors.join('\n')}`);
  }
}
