/**
 * Asset Manifest Contract (H1)
 *
 * Framework-free source of truth for all external atlases, backgrounds,
 * animation keys, frame names, FPS, body boxes, and foot pivots.
 *
 * Consumers (NEON gameplay/entities, HYDROGEN preload/animations/HUD) should
 * import keys and metadata from here rather than hardcoding strings or sizes.
 */

export interface BodyBoxSpec {
  /** Physics body width in pixels (at displayScale = 1). */
  width: number;
  /** Physics body height in pixels (at displayScale = 1). */
  height: number;
  /** X offset from top-left of the normalized sprite frame. */
  offsetX: number;
  /** Y offset from top-left of the normalized sprite frame. */
  offsetY: number;
}

export interface PivotSpec {
  /** Normalized horizontal origin (0.5 = horizontally centered). */
  originX: number;
  /** Normalized vertical origin (1.0 = bottom/feet). */
  originY: number;
  /** Y coordinate of feet within the normalized frame (pixels from top). */
  footY: number;
}

export interface AnimationDef {
  key: string;
  atlasKey: string;
  frames: string[];
  frameRate: number;
  repeat: number; // -1 for loop, 0 for play once
}

export interface CharacterAssetSpec {
  atlasKey: string;
  imagePath: string; // Vite base-relative path under public/
  atlasPath: string; // Vite base-relative JSON hash atlas path under public/
  frameWidth: number;
  frameHeight: number;
  displayScale: number;
  body: BodyBoxSpec;
  pivot: PivotSpec;
  animations: Record<string, AnimationDef>;
}

/** Phaser texture / atlas keys. */
export const ATLAS_KEYS = {
  hero: 'guardian-hero',
  keeper: 'npc-keeper',
  civilians: 'npc-civilians',
  cage: 'prop-cage',
  mushroom: 'enemy-mushroom',
  goblin: 'enemy-goblin',
  flyingEye: 'enemy-flying-eye',
  boss: 'boss-vortex',
  fx: 'fx-campaign',
} as const;

/** Static chapter background texture keys mapped by level ID. */
export const BG_KEYS = {
  '1-1': 'bg-lvl1',
  '1-2': 'bg-lvl2',
  '1-3': 'bg-lvl3',
  '1-4': 'bg-lvl4',
} as const;

export const BG_PATHS: Record<keyof typeof BG_KEYS, string> = {
  '1-1': 'assets/backgrounds/lvl1.png',
  '1-2': 'assets/backgrounds/lvl2.png',
  '1-3': 'assets/backgrounds/lvl3.png',
  '1-4': 'assets/backgrounds/lvl4.png',
};

/** Canonical animation keys referenced by gameplay and presentation. */
export const ANIM_KEYS = {
  hero: {
    idle: 'hero-idle',
    run: 'hero-run',
    takeoff: 'hero-takeoff',
    jump: 'hero-jump',
    fall: 'hero-fall',
    land: 'hero-land',
    slash: 'hero-slash',
    interact: 'hero-interact',
    hurt: 'hero-hurt',
  },
  keeper: {
    idle: 'keeper-idle',
    talk: 'keeper-talk',
    work: 'keeper-work',
    point: 'keeper-point',
    celebrate: 'keeper-celebrate',
  },
  mushroom: {
    idle: 'enemy-mushroom-idle',
    walk: 'enemy-mushroom-walk',
    attack: 'enemy-mushroom-attack',
    hurt: 'enemy-mushroom-hurt',
    defeated: 'enemy-mushroom-defeated',
  },
  goblin: {
    idle: 'enemy-goblin-idle',
    walk: 'enemy-goblin-walk',
    attack: 'enemy-goblin-attack',
    hurt: 'enemy-goblin-hurt',
    defeated: 'enemy-goblin-defeated',
  },
  flyingEye: {
    hover: 'enemy-flying-eye-hover',
    charge: 'enemy-flying-eye-charge',
    beam: 'enemy-flying-eye-beam',
    hurt: 'enemy-flying-eye-hurt',
    defeated: 'enemy-flying-eye-defeated',
  },
  boss: {
    idle: 'boss-vortex-idle',
    walk: 'boss-vortex-walk',
    windup: 'boss-vortex-windup',
    slam: 'boss-vortex-slam',
    beam: 'boss-vortex-beam',
    hurt: 'boss-vortex-hurt',
    defeated: 'boss-vortex-defeated',
  },
  cage: {
    closed: 'prop-cage-closed',
    open: 'prop-cage-open',
  },
  fx: {
    rescue: 'fx-rescue',
    gravity: 'fx-gravity',
    blast: 'fx-blast',
  },
} as const;

/** Tints for Level 3 / Level 4 stronger variants (data-driven). */
export const VARIANT_TINTS = {
  enhancedEye: 0xc084fc,
  eliteGoblin: 0x94a3b8,
  eliteEye: 0xf43f5e,
  gravityHeroGlow: 0xa855f7,
} as const;

/**
 * Civilian sprite frame prefixes inside `ATLAS_KEYS.civilians`.
 * Matches stable rescue IDs from GAME_DESIGN.md.
 */
export const CIVILIAN_FRAMES: Record<string, string[]> = {
  'l1-mira': ['mira-0', 'mira-1'],
  'l1-rowan': ['rowan-0', 'rowan-1'],
  'l1-luma': ['luma-0', 'luma-1'],
  'l2-ada': ['ada-0', 'ada-1'],
  'l2-bram': ['bram-0', 'bram-1'],
  'l2-cora': ['cora-0', 'cora-1'],
  'l2-dain': ['dain-0', 'dain-1'],
  'l2-elin': ['elin-0', 'elin-1'],
};

export const CHARACTER_MANIFEST: Record<
  'hero' | 'keeper' | 'mushroom' | 'goblin' | 'flyingEye' | 'boss',
  CharacterAssetSpec
> = {
  hero: {
    atlasKey: ATLAS_KEYS.hero,
    imagePath: 'assets/hero/hero.png',
    atlasPath: 'assets/hero/hero.json',
    frameWidth: 64,
    frameHeight: 64,
    displayScale: 1,
    body: { width: 20, height: 34, offsetX: 22, offsetY: 26 },
    pivot: { originX: 0.5, originY: 1, footY: 60 },
    animations: {
      idle: {
        key: ANIM_KEYS.hero.idle,
        atlasKey: ATLAS_KEYS.hero,
        frames: ['idle-0'],
        frameRate: 4,
        repeat: -1,
      },
      run: {
        key: ANIM_KEYS.hero.run,
        atlasKey: ATLAS_KEYS.hero,
        frames: ['run-0', 'run-1', 'run-2', 'run-3'],
        frameRate: 11,
        repeat: -1,
      },
      takeoff: {
        key: ANIM_KEYS.hero.takeoff,
        atlasKey: ATLAS_KEYS.hero,
        frames: ['takeoff-0'],
        frameRate: 12,
        repeat: 0,
      },
      jump: {
        key: ANIM_KEYS.hero.jump,
        atlasKey: ATLAS_KEYS.hero,
        frames: ['jump-0'],
        frameRate: 1,
        repeat: 0,
      },
      fall: {
        key: ANIM_KEYS.hero.fall,
        atlasKey: ATLAS_KEYS.hero,
        frames: ['fall-0'],
        frameRate: 1,
        repeat: 0,
      },
      land: {
        key: ANIM_KEYS.hero.land,
        atlasKey: ATLAS_KEYS.hero,
        frames: ['land-0'],
        frameRate: 10,
        repeat: 0,
      },
      slash: {
        key: ANIM_KEYS.hero.slash,
        atlasKey: ATLAS_KEYS.hero,
        frames: ['slash-0'],
        frameRate: 10,
        repeat: 0,
      },
      interact: {
        key: ANIM_KEYS.hero.interact,
        atlasKey: ATLAS_KEYS.hero,
        frames: ['takeoff-0', 'idle-0'],
        frameRate: 8,
        repeat: 0,
      },
      hurt: {
        key: ANIM_KEYS.hero.hurt,
        atlasKey: ATLAS_KEYS.hero,
        frames: ['fall-0'],
        frameRate: 8,
        repeat: 0,
      },
    },
  },

  keeper: {
    atlasKey: ATLAS_KEYS.keeper,
    imagePath: 'assets/keeper/keeper.png',
    atlasPath: 'assets/keeper/keeper.json',
    frameWidth: 64,
    frameHeight: 64,
    displayScale: 1,
    body: { width: 22, height: 36, offsetX: 21, offsetY: 24 },
    pivot: { originX: 0.5, originY: 1, footY: 60 },
    animations: {
      idle: {
        key: ANIM_KEYS.keeper.idle,
        atlasKey: ATLAS_KEYS.keeper,
        frames: ['idle-0', 'idle-1'],
        frameRate: 3,
        repeat: -1,
      },
      talk: {
        key: ANIM_KEYS.keeper.talk,
        atlasKey: ATLAS_KEYS.keeper,
        frames: ['talk-0', 'talk-1'],
        frameRate: 6,
        repeat: -1,
      },
      work: {
        key: ANIM_KEYS.keeper.work,
        atlasKey: ATLAS_KEYS.keeper,
        frames: ['work-0', 'work-1'],
        frameRate: 6,
        repeat: -1,
      },
      point: {
        key: ANIM_KEYS.keeper.point,
        atlasKey: ATLAS_KEYS.keeper,
        frames: ['point-0'],
        frameRate: 2,
        repeat: 0,
      },
      celebrate: {
        key: ANIM_KEYS.keeper.celebrate,
        atlasKey: ATLAS_KEYS.keeper,
        frames: ['celebrate-0', 'idle-1'],
        frameRate: 4,
        repeat: -1,
      },
    },
  },

  mushroom: {
    atlasKey: ATLAS_KEYS.mushroom,
    imagePath: 'assets/monsters/mushroom.png',
    atlasPath: 'assets/monsters/mushroom.json',
    frameWidth: 64,
    frameHeight: 64,
    displayScale: 1,
    body: { width: 26, height: 28, offsetX: 19, offsetY: 32 },
    pivot: { originX: 0.5, originY: 1, footY: 60 },
    animations: {
      idle: {
        key: ANIM_KEYS.mushroom.idle,
        atlasKey: ATLAS_KEYS.mushroom,
        frames: ['idle-0'],
        frameRate: 3,
        repeat: -1,
      },
      walk: {
        key: ANIM_KEYS.mushroom.walk,
        atlasKey: ATLAS_KEYS.mushroom,
        frames: ['walk-0', 'walk-1', 'walk-2', 'walk-3'],
        frameRate: 8,
        repeat: -1,
      },
      attack: {
        key: ANIM_KEYS.mushroom.attack,
        atlasKey: ATLAS_KEYS.mushroom,
        frames: ['attack-0'],
        frameRate: 10,
        repeat: 0,
      },
      hurt: {
        key: ANIM_KEYS.mushroom.hurt,
        atlasKey: ATLAS_KEYS.mushroom,
        frames: ['hurt-0'],
        frameRate: 8,
        repeat: 0,
      },
      defeated: {
        key: ANIM_KEYS.mushroom.defeated,
        atlasKey: ATLAS_KEYS.mushroom,
        frames: ['defeated-0'],
        frameRate: 6,
        repeat: 0,
      },
    },
  },

  goblin: {
    atlasKey: ATLAS_KEYS.goblin,
    imagePath: 'assets/monsters/goblin.png',
    atlasPath: 'assets/monsters/goblin.json',
    frameWidth: 64,
    frameHeight: 64,
    displayScale: 1,
    body: { width: 24, height: 34, offsetX: 20, offsetY: 26 },
    pivot: { originX: 0.5, originY: 1, footY: 60 },
    animations: {
      idle: {
        key: ANIM_KEYS.goblin.idle,
        atlasKey: ATLAS_KEYS.goblin,
        frames: ['idle-0'],
        frameRate: 3,
        repeat: -1,
      },
      walk: {
        key: ANIM_KEYS.goblin.walk,
        atlasKey: ATLAS_KEYS.goblin,
        frames: ['walk-0', 'walk-1', 'walk-2', 'walk-3'],
        frameRate: 8,
        repeat: -1,
      },
      attack: {
        key: ANIM_KEYS.goblin.attack,
        atlasKey: ATLAS_KEYS.goblin,
        frames: ['attack-0'],
        frameRate: 10,
        repeat: 0,
      },
      hurt: {
        key: ANIM_KEYS.goblin.hurt,
        atlasKey: ATLAS_KEYS.goblin,
        frames: ['hurt-0'],
        frameRate: 8,
        repeat: 0,
      },
      defeated: {
        key: ANIM_KEYS.goblin.defeated,
        atlasKey: ATLAS_KEYS.goblin,
        frames: ['defeated-0'],
        frameRate: 6,
        repeat: 0,
      },
    },
  },

  flyingEye: {
    atlasKey: ATLAS_KEYS.flyingEye,
    imagePath: 'assets/monsters/flying-eye.png',
    atlasPath: 'assets/monsters/flying-eye.json',
    frameWidth: 64,
    frameHeight: 64,
    displayScale: 1,
    body: { width: 26, height: 24, offsetX: 19, offsetY: 20 },
    pivot: { originX: 0.5, originY: 0.5, footY: 44 },
    animations: {
      hover: {
        key: ANIM_KEYS.flyingEye.hover,
        atlasKey: ATLAS_KEYS.flyingEye,
        frames: ['hover-0', 'hover-1', 'hover-2', 'hover-3'],
        frameRate: 9,
        repeat: -1,
      },
      charge: {
        key: ANIM_KEYS.flyingEye.charge,
        atlasKey: ATLAS_KEYS.flyingEye,
        frames: ['charge-0'],
        frameRate: 6,
        repeat: 0,
      },
      beam: {
        key: ANIM_KEYS.flyingEye.beam,
        atlasKey: ATLAS_KEYS.flyingEye,
        frames: ['beam-0'],
        frameRate: 10,
        repeat: 0,
      },
      hurt: {
        key: ANIM_KEYS.flyingEye.hurt,
        atlasKey: ATLAS_KEYS.flyingEye,
        frames: ['hurt-0'],
        frameRate: 8,
        repeat: 0,
      },
      defeated: {
        key: ANIM_KEYS.flyingEye.defeated,
        atlasKey: ATLAS_KEYS.flyingEye,
        frames: ['defeated-0'],
        frameRate: 6,
        repeat: 0,
      },
    },
  },

  boss: {
    atlasKey: ATLAS_KEYS.boss,
    imagePath: 'assets/boss/boss.png',
    atlasPath: 'assets/boss/boss.json',
    frameWidth: 224,
    frameHeight: 224,
    displayScale: 1,
    body: { width: 96, height: 150, offsetX: 64, offsetY: 66 },
    pivot: { originX: 0.5, originY: 1, footY: 216 },
    animations: {
      idle: {
        key: ANIM_KEYS.boss.idle,
        atlasKey: ATLAS_KEYS.boss,
        frames: ['idle-0'],
        frameRate: 3,
        repeat: -1,
      },
      walk: {
        key: ANIM_KEYS.boss.walk,
        atlasKey: ATLAS_KEYS.boss,
        frames: ['walk-0', 'walk-1'],
        frameRate: 5,
        repeat: -1,
      },
      windup: {
        key: ANIM_KEYS.boss.windup,
        atlasKey: ATLAS_KEYS.boss,
        frames: ['windup-0'],
        frameRate: 6,
        repeat: 0,
      },
      slam: {
        key: ANIM_KEYS.boss.slam,
        atlasKey: ATLAS_KEYS.boss,
        frames: ['slam-0'],
        frameRate: 8,
        repeat: 0,
      },
      beam: {
        key: ANIM_KEYS.boss.beam,
        atlasKey: ATLAS_KEYS.boss,
        frames: ['beam-0'],
        frameRate: 8,
        repeat: 0,
      },
      hurt: {
        key: ANIM_KEYS.boss.hurt,
        atlasKey: ATLAS_KEYS.boss,
        frames: ['hurt-0'],
        frameRate: 6,
        repeat: 0,
      },
      defeated: {
        key: ANIM_KEYS.boss.defeated,
        atlasKey: ATLAS_KEYS.boss,
        frames: ['defeated-0'],
        frameRate: 4,
        repeat: 0,
      },
    },
  },
};

export const PROP_MANIFEST = {
  civilians: {
    atlasKey: ATLAS_KEYS.civilians,
    imagePath: 'assets/npc/civilians.png',
    atlasPath: 'assets/npc/civilians.json',
    frameWidth: 48,
    frameHeight: 48,
    body: { width: 20, height: 32, offsetX: 14, offsetY: 14 },
    pivot: { originX: 0.5, originY: 1, footY: 46 },
  },
  cage: {
    atlasKey: ATLAS_KEYS.cage,
    imagePath: 'assets/npc/cage.png',
    atlasPath: 'assets/npc/cage.json',
    frameWidth: 48,
    frameHeight: 48,
    body: { width: 38, height: 42, offsetX: 5, offsetY: 4 },
    pivot: { originX: 0.5, originY: 1, footY: 46 },
  },
  fx: {
    atlasKey: ATLAS_KEYS.fx,
    imagePath: 'assets/npc/fx.png',
    atlasPath: 'assets/npc/fx.json',
    frameWidth: 48,
    frameHeight: 48,
  },
} as const;
