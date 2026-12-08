import type { WeaponId } from '@/types';

export interface AbilitySnapshot {
  hasBlade: boolean;
  hasBlaster: boolean;
  hasGravity: boolean;
  energy: number;
  maxEnergy: number;
}

export const ENERGY_DEFAULTS = {
  max: 100,
  blastCost: 10,
  capsuleAmount: 25,
} as const;

/**
 * Pure, framework-free ability gating and energy manager.
 *
 * Enforces campaign progression rules:
 *  - Chapter 1: movement + stomp only (no weapons, no gravity)
 *  - Chapter 2: starts unarmed; unlocks blade + blaster in Keeper's workshop
 *  - Chapter 3: starts with blade + blaster; unlocks gravity at reactor
 *  - Chapter 4: starts with blade + blaster + gravity
 */
export class AbilityManager {
  hasBlade = false;
  hasBlaster = false;
  hasGravity = false;
  energy: number = ENERGY_DEFAULTS.max;
  readonly maxEnergy: number = ENERGY_DEFAULTS.max;

  constructor(initial?: Partial<AbilitySnapshot>) {
    if (initial) {
      this.hasBlade = Boolean(initial.hasBlade);
      this.hasBlaster = Boolean(initial.hasBlaster);
      this.hasGravity = Boolean(initial.hasGravity);
      this.energy =
        typeof initial.energy === 'number'
          ? Math.max(0, Math.min(this.maxEnergy, initial.energy))
          : this.maxEnergy;
    }
  }

  /** Canonical chapter-start loadout (used for normal play and U-unlock direct access). */
  static forChapter(chapter: number): AbilityManager {
    if (chapter >= 4) {
      return new AbilityManager({
        hasBlade: true,
        hasBlaster: true,
        hasGravity: true,
        energy: ENERGY_DEFAULTS.max,
      });
    }
    if (chapter === 3) {
      return new AbilityManager({
        hasBlade: true,
        hasBlaster: true,
        hasGravity: false,
        energy: ENERGY_DEFAULTS.max,
      });
    }
    return new AbilityManager({
      hasBlade: false,
      hasBlaster: false,
      hasGravity: false,
      energy: ENERGY_DEFAULTS.max,
    });
  }

  unlockWeapon(weaponId: WeaponId): boolean {
    if (weaponId === 'guardian-blade') {
      if (this.hasBlade) return false;
      this.hasBlade = true;
      return true;
    }
    if (weaponId === 'energy-blaster') {
      if (this.hasBlaster) return false;
      this.hasBlaster = true;
      return true;
    }
    return false;
  }

  unlockGravity(): boolean {
    if (this.hasGravity) return false;
    this.hasGravity = true;
    return true;
  }

  get unlockedWeapons(): WeaponId[] {
    const out: WeaponId[] = [];
    if (this.hasBlade) out.push('guardian-blade');
    if (this.hasBlaster) out.push('energy-blaster');
    return out;
  }

  canMelee(): boolean {
    return this.hasBlade;
  }

  canBlast(cost: number = ENERGY_DEFAULTS.blastCost): boolean {
    return this.hasBlaster && this.energy >= cost;
  }

  spendEnergy(amount: number): boolean {
    if (amount <= 0) return true;
    if (this.energy < amount) return false;
    this.energy = Math.max(0, this.energy - amount);
    return true;
  }

  addEnergy(amount: number): number {
    if (amount <= 0) return 0;
    const before = this.energy;
    this.energy = Math.min(this.maxEnergy, this.energy + amount);
    return this.energy - before;
  }

  snapshot(): AbilitySnapshot {
    return {
      hasBlade: this.hasBlade,
      hasBlaster: this.hasBlaster,
      hasGravity: this.hasGravity,
      energy: this.energy,
      maxEnergy: this.maxEnergy,
    };
  }

  restore(snap: AbilitySnapshot): void {
    this.hasBlade = snap.hasBlade;
    this.hasBlaster = snap.hasBlaster;
    this.hasGravity = snap.hasGravity;
    this.energy = Math.max(0, Math.min(this.maxEnergy, snap.energy));
  }
}
