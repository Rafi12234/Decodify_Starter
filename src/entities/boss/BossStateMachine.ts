import type { BossPhase, BossState } from '@/types';

export type BossAttackKind = 'slam' | 'beam' | 'polarity';

export const BOSS_CONFIG = {
  name: 'Lord Vortex — Gravity Titan',
  maxHp: 1000,
  points: 1000,
  introMs: 900,
  phaseTimings: {
    1: { telegraphMs: 900, attackMs: 500, recoverMs: 2800 },
    2: { telegraphMs: 800, attackMs: 550, recoverMs: 2400 },
    3: { telegraphMs: 700, attackMs: 600, recoverMs: 2100 },
  },
} as const;

export function computeBossPhase(hp: number, maxHp: number = BOSS_CONFIG.maxHp): BossPhase {
  if (maxHp <= 0) return 3;
  const ratio = hp / maxHp;
  if (ratio > 0.66) return 1;
  if (ratio > 0.33) return 2;
  return 3;
}

export interface BossStepEvent {
  stateChanged: boolean;
  state: BossState;
  phase: BossPhase;
  attack: BossAttackKind;
  vulnerable: boolean;
  lane: 'floor' | 'mid' | 'ceiling';
}

export interface BossDamageResult {
  applied: boolean;
  hp: number;
  phase: BossPhase;
  phaseChanged: boolean;
  defeated: boolean;
}

/**
 * Pure, framework-free 3-phase boss state machine:
 *   idle → intro → telegraph → attack → recover → telegraph → ... → defeated
 */
export class BossStateMachine {
  readonly maxHp: number;
  hp: number;
  state: BossState = 'idle';
  phase: BossPhase = 1;
  currentAttack: BossAttackKind = 'slam';
  currentLane: 'floor' | 'mid' | 'ceiling' = 'floor';

  private stateElapsedMs = 0;
  private attackCounter = 0;

  constructor(maxHp: number = BOSS_CONFIG.maxHp) {
    this.maxHp = maxHp;
    this.hp = maxHp;
  }

  get isAlive(): boolean {
    return this.state !== 'defeated' && this.hp > 0;
  }

  get isVulnerable(): boolean {
    return this.state === 'recover' && this.isAlive;
  }

  startFight(): boolean {
    if (this.state !== 'idle') return false;
    this.state = 'intro';
    this.stateElapsedMs = 0;
    return true;
  }

  private pickNextAttack(): { attack: BossAttackKind; lane: 'floor' | 'mid' | 'ceiling' } {
    const idx = this.attackCounter++;
    if (this.phase === 1) {
      return { attack: 'slam', lane: 'floor' };
    }
    if (this.phase === 2) {
      return idx % 2 === 0
        ? { attack: 'beam', lane: 'mid' }
        : { attack: 'slam', lane: 'floor' };
    }
    // Phase 3: alternate ceiling/floor polarity lanes and beam
    const mod = idx % 3;
    if (mod === 0) return { attack: 'polarity', lane: 'ceiling' };
    if (mod === 1) return { attack: 'beam', lane: 'mid' };
    return { attack: 'slam', lane: 'floor' };
  }

  tick(deltaMs: number): BossStepEvent {
    let stateChanged = false;
    if (this.state === 'idle' || this.state === 'defeated' || deltaMs <= 0) {
      return {
        stateChanged: false,
        state: this.state,
        phase: this.phase,
        attack: this.currentAttack,
        vulnerable: this.isVulnerable,
        lane: this.currentLane,
      };
    }

    this.stateElapsedMs += deltaMs;
    const timing = BOSS_CONFIG.phaseTimings[this.phase];

    if (this.state === 'intro' && this.stateElapsedMs >= BOSS_CONFIG.introMs) {
      this.enterTelegraph();
      stateChanged = true;
    } else if (this.state === 'telegraph' && this.stateElapsedMs >= timing.telegraphMs) {
      this.state = 'attack';
      this.stateElapsedMs = 0;
      stateChanged = true;
    } else if (this.state === 'attack' && this.stateElapsedMs >= timing.attackMs) {
      this.state = 'recover';
      this.stateElapsedMs = 0;
      stateChanged = true;
    } else if (this.state === 'recover' && this.stateElapsedMs >= timing.recoverMs) {
      this.enterTelegraph();
      stateChanged = true;
    }

    return {
      stateChanged,
      state: this.state,
      phase: this.phase,
      attack: this.currentAttack,
      vulnerable: this.isVulnerable,
      lane: this.currentLane,
    };
  }

  private enterTelegraph(): void {
    const next = this.pickNextAttack();
    this.currentAttack = next.attack;
    this.currentLane = next.lane;
    this.state = 'telegraph';
    this.stateElapsedMs = 0;
  }

  applyDamage(amount: number): BossDamageResult {
    if (!this.isVulnerable || amount <= 0) {
      return {
        applied: false,
        hp: this.hp,
        phase: this.phase,
        phaseChanged: false,
        defeated: false,
      };
    }

    const prevPhase = this.phase;
    this.hp = Math.max(0, this.hp - amount);
    this.phase = computeBossPhase(this.hp, this.maxHp);
    const defeated = this.hp === 0;
    if (defeated) {
      this.state = 'defeated';
    }

    return {
      applied: true,
      hp: this.hp,
      phase: this.phase,
      phaseChanged: this.phase !== prevPhase,
      defeated,
    };
  }

  warningText(): string {
    if (this.currentAttack === 'slam') return 'WARNING: Ground Slam — invert to ceiling!';
    if (this.currentAttack === 'beam') return 'WARNING: Gravity Beam — avoid center lane!';
    return 'WARNING: Polarity Surge — ceiling lane active!';
  }
}
