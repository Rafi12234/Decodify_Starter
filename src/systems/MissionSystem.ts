import type { MissionDef, MissionSnapshot } from '@/types';
/** Per-attempt state; scene supplies active gameplay time (not wall time). */
export class MissionSystem {
  private remainingMs: number;
  private readonly required: Set<string>;
  private readonly rescued = new Set<string>();
  constructor(def: MissionDef) {
    this.remainingMs = def.timerSeconds * 1000;
    this.required = new Set(def.rescueIds);
  }
  get expired(): boolean { return this.remainingMs <= 0; }
  tick(deltaMs: number): void {
    if (Number.isFinite(deltaMs) && deltaMs > 0) this.remainingMs = Math.max(0, this.remainingMs - deltaMs);
  }
  rescue(id: string): boolean {
    if (this.expired || !this.required.has(id) || this.rescued.has(id)) return false;
    this.rescued.add(id);
    return true;
  }
  canExit(): boolean { return !this.expired && this.rescued.size === this.required.size; }
  snapshot(): MissionSnapshot {
    return {remainingSeconds: Math.ceil(this.remainingMs / 1000), rescued: this.rescued.size, required: this.required.size, canExit: this.canExit()};
  }
}
