import type { MissionDef, MissionSnapshot } from '@/types';

/** Per-attempt objectives. No wall-clock timers or rendering dependencies. */
export class MissionSystem {
  private remainingMs: number;
  private readonly required: Set<string>;
  private readonly rescued = new Set<string>();
  private readonly weaponIds: Set<string>;
  private readonly weapons = new Set<string>();
  private readonly fragmentIds: Set<string>;
  private readonly fragments = new Set<string>();
  private readonly switchIds: Set<string>;
  private readonly switches = new Set<string>();
  private running: boolean;
  private bossStarted = false;
  private bossDefeated = false;
  private coreNeutralized = false;
  energy = 0;
  constructor(private readonly def: MissionDef) {
    this.remainingMs = def.timerSeconds * 1000;
    this.required = new Set(def.rescueIds);
    this.weaponIds = new Set(def.requiredWeaponIds ?? []);
    this.fragmentIds = new Set(def.fragmentIds ?? []);
    this.switchIds = new Set(def.switchIds ?? []);
    this.running = def.timerStart === 'level-start' || def.timerStart === 'fortress';
    // Later chapters inherit the workshop equipment, including judge direct access.
    if (def.timerStart === 'reactor' || def.timerStart === 'fortress') for (const id of this.weaponIds) this.collectWeapon(id);
  }
  get expired(): boolean { return this.running && this.remainingMs <= 0; }
  get timerRunning(): boolean { return this.running; }
  get equipped(): boolean { return this.weapons.size === this.weaponIds.size; }
  hasWeapon(id: string): boolean { return this.weapons.has(id); }
  collectWeapon(id: string): boolean {
    if (!this.weaponIds.has(id) || this.weapons.has(id)) return false;
    this.weapons.add(id);
    if (id === 'energy-blaster') this.energy = 100;
    return true;
  }
  enterCity(): boolean {
    if (this.def.timerStart !== 'city-entry' || this.running || !this.equipped) return false;
    this.running = true;
    return true;
  }
  activateReactor(): boolean {
    if (this.def.timerStart !== 'reactor' || this.running || !this.equipped) return false;
    this.running = true;
    return true;
  }
  get gravityUnlocked(): boolean { return (this.def.timerStart === 'reactor' || this.def.timerStart === 'fortress') && this.running; }
  hasSwitch(id: string): boolean { return this.switches.has(id); }
  activateSwitch(id: string): boolean {
    if (!this.gravityUnlocked || this.expired || !this.switchIds.has(id) || this.switches.has(id)) return false;
    this.switches.add(id);
    return true;
  }
  get allSwitches(): boolean { return this.switches.size === this.switchIds.size; }
  get readyForBoss(): boolean {
    return this.def.timerStart === 'fortress' && !this.expired && this.equipped && this.allSwitches && this.rescued.size === this.required.size;
  }
  beginBoss(): boolean {
    if (!this.readyForBoss || this.bossStarted) return false;
    this.bossStarted = true;
    return true;
  }
  defeatBoss(): boolean {
    if (!this.bossStarted || this.bossDefeated) return false;
    this.bossDefeated = true;
    return true;
  }
  neutralizeCore(): boolean {
    if (!this.bossDefeated || this.coreNeutralized) return false;
    this.coreNeutralized = true;
    return true;
  }
  tick(deltaMs: number): void {
    if (this.running && !this.bossStarted && Number.isFinite(deltaMs) && deltaMs > 0) this.remainingMs = Math.max(0, this.remainingMs - deltaMs);
  }
  rescue(id: string): boolean {
    if (!this.running || this.expired || (this.def.timerStart === 'fortress' && !this.allSwitches) || !this.required.has(id) || this.rescued.has(id)) return false;
    this.rescued.add(id);
    return true;
  }
  collectFragment(id: string): boolean {
    if (!this.running || this.expired || !this.fragmentIds.has(id) || this.fragments.has(id)) return false;
    this.fragments.add(id);
    return true;
  }
  refill(amount: number): boolean {
    if (!this.hasWeapon('energy-blaster') || this.energy >= 100 || !Number.isFinite(amount) || amount <= 0) return false;
    this.energy = Math.min(100, this.energy + amount);
    return true;
  }
  spendBlast(): boolean {
    if (!this.hasWeapon('energy-blaster') || this.energy < 10 || this.expired) return false;
    this.energy -= 10;
    return true;
  }
  canExit(): boolean { return this.running && !this.expired && this.equipped && this.rescued.size === this.required.size && this.fragments.size === this.fragmentIds.size && this.allSwitches && (this.def.timerStart !== 'fortress' || (this.bossStarted && this.bossDefeated && this.coreNeutralized)); }
  snapshot(): MissionSnapshot {
    const base = {remainingSeconds: Math.ceil(this.remainingMs / 1000), rescued: this.rescued.size, required: this.required.size, canExit: this.canExit()};
    if (this.def.timerStart === 'fortress') return {...base, timerRunning:!this.bossStarted, weapons:this.weapons.size, energy:this.energy, switches:this.switches.size, switchesRequired:this.switchIds.size, gravityUnlocked:true, bossStarted:this.bossStarted, bossDefeated:this.bossDefeated, coreNeutralized:this.coreNeutralized};
    if (this.def.timerStart === 'reactor') return {...base, timerRunning:this.running, weapons:this.weapons.size, energy:this.energy, fragments:this.fragments.size, fragmentsRequired:this.fragmentIds.size, switches:this.switches.size, switchesRequired:this.switchIds.size, gravityUnlocked:this.gravityUnlocked};
    return this.def.timerStart === 'city-entry' ? {...base, timerRunning:this.running, weapons:this.weapons.size, energy:this.energy, fragments:this.fragments.size, fragmentsRequired:this.fragmentIds.size} : base;
  }
}
