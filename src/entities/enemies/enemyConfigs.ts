import { ENTITY_TYPES } from '@/data/entityIds';

export type EnemyBehavior = 'patrol' | 'patrol-lunge' | 'fly';

export interface EnemyArchetypeConfig {
  type: string;
  behavior: EnemyBehavior;
  hp: number;
  speed: number;
  points: number;
  stompable: boolean;
  isElite: boolean;
  /** Default fallback tint before N7 binds custom art. */
  fallbackTint: number;
  /** Aggro horizontal range in px for lunge / swoop. */
  aggroRange?: number;
}

/**
 * Data-driven enemy stats for all four chapters (docs/GAME_DESIGN.md &
 * docs/IMPLEMENTATION_PLAN.md). Level JSON specs may override `hp` or `speed`.
 */
export const ENEMY_CONFIGS: Record<string, EnemyArchetypeConfig> = {
  [ENTITY_TYPES.enemyMushroom]: {
    type: ENTITY_TYPES.enemyMushroom,
    behavior: 'patrol',
    hp: 50,
    speed: 58,
    points: 50,
    stompable: true,
    isElite: false,
    fallbackTint: 0xd97706,
  },
  [ENTITY_TYPES.enemySlime]: {
    type: ENTITY_TYPES.enemySlime,
    behavior: 'patrol',
    hp: 50,
    speed: 48,
    points: 50,
    stompable: true,
    isElite: false,
    fallbackTint: 0x22c55e,
  },
  [ENTITY_TYPES.enemyGoblin]: {
    type: ENTITY_TYPES.enemyGoblin,
    behavior: 'patrol-lunge',
    hp: 120,
    speed: 82,
    points: 75,
    stompable: true,
    isElite: false,
    fallbackTint: 0x84cc16,
    aggroRange: 170,
  },
  [ENTITY_TYPES.enemySkeleton]: {
    type: ENTITY_TYPES.enemySkeleton,
    behavior: 'patrol-lunge',
    hp: 150,
    speed: 74,
    points: 75,
    stompable: true,
    isElite: false,
    fallbackTint: 0xe2e8f0,
    aggroRange: 160,
  },
  [ENTITY_TYPES.enemyFlyingEye]: {
    type: ENTITY_TYPES.enemyFlyingEye,
    behavior: 'fly',
    hp: 100,
    speed: 88,
    points: 80,
    stompable: false,
    isElite: false,
    fallbackTint: 0xa855f7,
    aggroRange: 210,
  },
  [ENTITY_TYPES.enemyBat]: {
    type: ENTITY_TYPES.enemyBat,
    behavior: 'fly',
    hp: 120,
    speed: 105,
    points: 80,
    stompable: false,
    isElite: false,
    fallbackTint: 0x6366f1,
    aggroRange: 200,
  },
  [ENTITY_TYPES.enemyMimic]: {
    type: ENTITY_TYPES.enemyMimic,
    behavior: 'patrol-lunge',
    hp: 180,
    speed: 90,
    points: 100,
    stompable: false,
    isElite: true,
    fallbackTint: 0xf43f5e,
    aggroRange: 190,
  },
  [ENTITY_TYPES.enemyEliteSkeleton]: {
    type: ENTITY_TYPES.enemyEliteSkeleton,
    behavior: 'patrol-lunge',
    hp: 220,
    speed: 94,
    points: 100,
    stompable: false,
    isElite: true,
    fallbackTint: 0x38bdf8,
    aggroRange: 210,
  },
  [ENTITY_TYPES.enemyEliteEye]: {
    type: ENTITY_TYPES.enemyEliteEye,
    behavior: 'fly',
    hp: 180,
    speed: 112,
    points: 100,
    stompable: false,
    isElite: true,
    fallbackTint: 0xc084fc,
    aggroRange: 240,
  },
  [ENTITY_TYPES.enemyWizard]: {
    type: ENTITY_TYPES.enemyWizard,
    behavior: 'fly',
    hp: 240,
    speed: 68,
    points: 120,
    stompable: false,
    isElite: true,
    fallbackTint: 0xf59e0b,
    aggroRange: 260,
  },
};
