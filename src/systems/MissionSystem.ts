import type { LevelDef, MissionConfig, MissionSnapshot, WeaponId } from '@/types';

/** Canonical score values from docs/GAME_DESIGN.md. */
export const SCORE_VALUES = {
  coin: 10,
  rescue: 100,
  enemy: 50,
  elite: 100,
  fragment: 150,
  boss: 1000,
  timeBonusPerSec: 2,
} as const;

export interface MissionInitOptions {
  /** Initial weapons already unlocked (e.g. Chapters 3–4 or U-unlock). */
  initialWeapons?: WeaponId[];
  /** Whether gravity inversion is already unlocked at chapter start (Chapter 4). */
  initialGravityUnlocked?: boolean;
}

/**
 * Pure, framework-free mission state manager.
 *
 * Owns rescue/switch/fragment/weapon sets, active countdown timer, and exit
 * gate predicates. Emits no Phaser objects directly — callers read `snapshot()`
 * and emit `mission:updated` / `mission:timer` on the EventBus.
 */
export class MissionSystem {
  readonly levelId: string;
  readonly levelName: string;
  readonly config?: MissionConfig;

  private rescued = new Set<string>();
  private switches = new Set<string>();
  private fragments = new Set<string>();
  private weapons = new Set<WeaponId>();
  private crystalCollected = false;
  private gravityUnlocked = false;
  private bossDefeated = false;
  private coreNeutralized = false;

  private remainingMs = 0;
  private timerActive = false;
  private timerExpired = false;
  private completed = false;
  private timeBonusAwarded = false;

  constructor(level: Pick<LevelDef, 'id' | 'name' | 'mission'>, options: MissionInitOptions = {}) {
    this.levelId = level.id;
    this.levelName = level.name;
    this.config = level.mission;

    if (options.initialWeapons) {
      for (const w of options.initialWeapons) this.weapons.add(w);
    }
    if (options.initialGravityUnlocked) {
      this.gravityUnlocked = true;
    }

    const timerSeconds = this.config?.timerSeconds;
    if (typeof timerSeconds === 'number' && timerSeconds > 0) {
      this.remainingMs = timerSeconds * 1000;
      const startMode = this.config?.timerStart ?? 'level-start';
      this.timerActive = startMode === 'level-start';
    }
  }

  get chapter(): number {
    return this.config?.chapter ?? 1;
  }

  get timerRemainingMs(): number {
    return this.remainingMs;
  }

  get isTimerActive(): boolean {
    return this.timerActive;
  }

  get isTimerExpired(): boolean {
    return this.timerExpired;
  }

  get hasTimer(): boolean {
    return typeof this.config?.timerSeconds === 'number' && this.config.timerSeconds > 0;
  }

  /** Start a deferred timer (e.g. Chapter 2 city entry or Chapter 3 reactor pickup). */
  startTimer(): boolean {
    if (!this.hasTimer || this.timerActive || this.timerExpired || this.completed) return false;
    this.timerActive = true;
    return true;
  }

  /** Freeze timer (e.g. Chapter 4 boss arena entry or level clear). */
  pauseTimer(): void {
    this.timerActive = false;
  }

  /**
   * Advance the mission timer by `deltaMs`.
   * Returns `true` exactly once on the tick the timer reaches zero.
   */
  tick(deltaMs: number): boolean {
    if (!this.timerActive || this.timerExpired || this.completed || deltaMs <= 0) return false;
    this.remainingMs = Math.max(0, this.remainingMs - deltaMs);
    if (this.remainingMs === 0) {
      this.timerActive = false;
      this.timerExpired = true;
      return true;
    }
    return false;
  }

  /** Idempotently mark a captive as rescued. */
  rescue(id: string): boolean {
    if (!id || this.rescued.has(id)) return false;
    this.rescued.add(id);
    return true;
  }

  /** Idempotently mark a security switch as activated. */
  activateSwitch(id: string): boolean {
    if (!id || this.switches.has(id)) return false;
    this.switches.add(id);
    return true;
  }

  /** Idempotently mark an energy fragment as collected. */
  collectFragment(id: string): boolean {
    if (!id || this.fragments.has(id)) return false;
    this.fragments.add(id);
    return true;
  }

  /** Idempotently collect a weapon. */
  collectWeapon(weaponId: WeaponId): boolean {
    if (this.weapons.has(weaponId)) return false;
    this.weapons.add(weaponId);
    return true;
  }

  /** Idempotently collect the Gravity Crystal (Chapter 2). */
  collectCrystal(): boolean {
    if (this.crystalCollected) return false;
    this.crystalCollected = true;
    return true;
  }

  /** Idempotently unlock gravity inversion (Chapter 3 reactor). */
  unlockGravity(): boolean {
    if (this.gravityUnlocked) return false;
    this.gravityUnlocked = true;
    if (this.config?.timerStart === 'reactor') {
      this.startTimer();
    }
    return true;
  }

  /** Idempotently record Lord Vortex's defeat (Chapter 4). */
  markBossDefeated(): boolean {
    if (this.bossDefeated) return false;
    this.bossDefeated = true;
    return true;
  }

  /** Idempotently neutralize the Gravity Core (Chapter 4). */
  neutralizeCore(): boolean {
    if (this.coreNeutralized) return false;
    this.coreNeutralized = true;
    return true;
  }

  /** Mark mission completed and freeze timer. */
  markCompleted(): void {
    this.completed = true;
    this.timerActive = false;
  }

  /** Calculate remaining-time bonus once on level completion. */
  claimTimeBonus(): number {
    if (this.timeBonusAwarded || !this.hasTimer || this.timerExpired) return 0;
    this.timeBonusAwarded = true;
    return Math.floor(this.remainingMs / 1000) * SCORE_VALUES.timeBonusPerSec;
  }

  hasWeapon(weaponId: WeaponId): boolean {
    return this.weapons.has(weaponId);
  }

  hasAllRequiredWeapons(): boolean {
    const req = this.config?.requiredWeaponIds ?? [];
    return req.every((w) => this.weapons.has(w));
  }

  hasAllRescues(): boolean {
    const req = this.config?.rescueIds ?? [];
    return req.every((id) => this.rescued.has(id));
  }

  hasAllSwitches(): boolean {
    const req = this.config?.switchIds ?? [];
    return req.every((id) => this.switches.has(id));
  }

  hasAllFragments(): boolean {
    const req = this.config?.fragmentIds ?? [];
    return req.every((id) => this.fragments.has(id));
  }

  get isGravityUnlocked(): boolean {
    return this.gravityUnlocked;
  }

  get isBossDefeated(): boolean {
    return this.bossDefeated;
  }

  get isCoreNeutralized(): boolean {
    return this.coreNeutralized;
  }

  get isCrystalCollected(): boolean {
    return this.crystalCollected;
  }

  /** Human-readable list of objectives still blocking the exit. */
  missingObjectives(): string[] {
    if (!this.config) return [];
    const missing: string[] = [];

    const reqWeapons = this.config.requiredWeaponIds ?? [];
    if (reqWeapons.length > 0 && !this.hasAllRequiredWeapons()) {
      const done = reqWeapons.filter((w) => this.weapons.has(w)).length;
      missing.push(`Collect weapons (${done}/${reqWeapons.length})`);
    }

    const reqRescues = this.config.rescueIds ?? [];
    if (reqRescues.length > 0 && !this.hasAllRescues()) {
      const done = reqRescues.filter((id) => this.rescued.has(id)).length;
      missing.push(`Rescue captives (${done}/${reqRescues.length})`);
    }

    if (this.config.crystalRequired && !this.crystalCollected) {
      missing.push('Collect Gravity Crystal');
    }

    if (this.config.gravityRequired && !this.gravityUnlocked) {
      missing.push('Acquire Gravity Power');
    }

    const reqSwitches = this.config.switchIds ?? [];
    if (reqSwitches.length > 0 && !this.hasAllSwitches()) {
      const done = reqSwitches.filter((id) => this.switches.has(id)).length;
      missing.push(`Activate switches (${done}/${reqSwitches.length})`);
    }

    const reqFragments = this.config.fragmentIds ?? [];
    if (reqFragments.length > 0 && !this.hasAllFragments()) {
      const done = reqFragments.filter((id) => this.fragments.has(id)).length;
      missing.push(`Collect fragments (${done}/${reqFragments.length})`);
    }

    if (this.config.bossRequired && !this.bossDefeated) {
      missing.push('Defeat Lord Vortex');
    }

    if (this.config.coreRequired && !this.coreNeutralized) {
      missing.push('Neutralize Gravity Core');
    }

    return missing;
  }

  /** True when all required mission objectives are satisfied. */
  canExit(): boolean {
    return this.missingObjectives().length === 0;
  }

  /** Short active objective line for the HUD banner. */
  objectiveText(): string {
    const missing = this.missingObjectives();
    if (missing.length === 0) return 'Exit unlocked — reach the portal!';
    return missing[0];
  }

  /** Full immutable snapshot for HUD and AI hint context. */
  snapshot(): MissionSnapshot {
    const cfg = this.config;
    return {
      levelId: this.levelId,
      chapter: this.chapter,
      title: cfg?.title ?? this.levelName,
      timerMs: this.remainingMs,
      timerActive: this.timerActive,
      timerExpired: this.timerExpired,
      rescued: [...this.rescued],
      requiredRescues: [...(cfg?.rescueIds ?? [])],
      switches: [...this.switches],
      requiredSwitches: [...(cfg?.switchIds ?? [])],
      fragments: [...this.fragments],
      requiredFragments: [...(cfg?.fragmentIds ?? [])],
      weapons: [...this.weapons],
      requiredWeapons: [...(cfg?.requiredWeaponIds ?? [])],
      crystalCollected: this.crystalCollected,
      crystalRequired: Boolean(cfg?.crystalRequired),
      gravityUnlocked: this.gravityUnlocked,
      gravityRequired: Boolean(cfg?.gravityRequired),
      bossDefeated: this.bossDefeated,
      bossRequired: Boolean(cfg?.bossRequired),
      coreNeutralized: this.coreNeutralized,
      coreRequired: Boolean(cfg?.coreRequired),
      exitUnlocked: this.canExit(),
      objectiveText: this.objectiveText(),
    };
  }
}
