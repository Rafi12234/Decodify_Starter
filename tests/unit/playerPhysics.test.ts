import { describe, expect, it } from 'vitest';
import { AbilityManager, ENERGY_DEFAULTS } from '@/systems/AbilityManager';
import {
  computeFlippedOffsetY,
  computeGravityOffsetY,
  computeJumpVelocity,
  isMovingAwayFromGravity,
  resolvePlayerAnimState,
} from '@/systems/PlayerPhysics';

describe('PlayerPhysics gravity & animation priority', () => {
  it('computes per-body gravity offset without mutating world gravity', () => {
    expect(computeGravityOffsetY(1, 1900)).toBe(0);
    expect(computeGravityOffsetY(-1, 1900)).toBe(-3800);
  });

  it('computes sign-aware jump velocity and ascent direction', () => {
    expect(computeJumpVelocity(1, 650)).toBe(-650);
    expect(computeJumpVelocity(-1, 650)).toBe(650);

    expect(isMovingAwayFromGravity(-200, 1)).toBe(true);
    expect(isMovingAwayFromGravity(200, 1)).toBe(false);
    expect(isMovingAwayFromGravity(200, -1)).toBe(true);
    expect(isMovingAwayFromGravity(-200, -1)).toBe(false);
  });

  it('mirrors vertical hitbox offset when sprite is flipped', () => {
    expect(computeFlippedOffsetY(32, 24, 5, 1)).toBe(5);
    expect(computeFlippedOffsetY(32, 24, 5, -1)).toBe(3);
  });

  it('enforces strict animation priority: death > hurt > attack > interact > land > jump/fall > run > idle', () => {
    const base = {
      dead: false,
      hurtActive: false,
      attackActive: false,
      interactActive: false,
      landActive: false,
      onGround: true,
      velocityX: 0,
      velocityY: 0,
      gravityDir: 1 as const,
    };

    expect(resolvePlayerAnimState({ ...base, dead: true, hurtActive: true, attackActive: true })).toBe('death');
    expect(resolvePlayerAnimState({ ...base, hurtActive: true, attackActive: true })).toBe('hurt');
    expect(resolvePlayerAnimState({ ...base, attackActive: true, interactActive: true, velocityX: 200 })).toBe('attack');
    expect(resolvePlayerAnimState({ ...base, interactActive: true, landActive: true })).toBe('interact');
    expect(resolvePlayerAnimState({ ...base, landActive: true, velocityX: 150 })).toBe('land');
    expect(resolvePlayerAnimState({ ...base, onGround: false, velocityY: -120 })).toBe('jump');
    expect(resolvePlayerAnimState({ ...base, onGround: false, velocityY: 120 })).toBe('fall');
    expect(resolvePlayerAnimState({ ...base, onGround: false, velocityY: 120, gravityDir: -1 })).toBe('jump');
    expect(resolvePlayerAnimState({ ...base, velocityX: 100 })).toBe('run');
    expect(resolvePlayerAnimState(base)).toBe('idle');
  });
});

describe('AbilityManager', () => {
  it('initializes chapter loadouts according to campaign progression', () => {
    const ch1 = AbilityManager.forChapter(1);
    expect(ch1.hasBlade).toBe(false);
    expect(ch1.hasBlaster).toBe(false);
    expect(ch1.hasGravity).toBe(false);

    const ch2 = AbilityManager.forChapter(2);
    expect(ch2.hasBlade).toBe(false);
    expect(ch2.hasBlaster).toBe(false);
    expect(ch2.hasGravity).toBe(false);

    const ch3 = AbilityManager.forChapter(3);
    expect(ch3.hasBlade).toBe(true);
    expect(ch3.hasBlaster).toBe(true);
    expect(ch3.hasGravity).toBe(false);

    const ch4 = AbilityManager.forChapter(4);
    expect(ch4.hasBlade).toBe(true);
    expect(ch4.hasBlaster).toBe(true);
    expect(ch4.hasGravity).toBe(true);
  });

  it('spends and refills energy within [0, maxEnergy]', () => {
    const ab = AbilityManager.forChapter(3);
    expect(ab.energy).toBe(ENERGY_DEFAULTS.max);
    expect(ab.spendEnergy(30)).toBe(true);
    expect(ab.energy).toBe(70);
    expect(ab.spendEnergy(80)).toBe(false);
    expect(ab.energy).toBe(70);
    expect(ab.addEnergy(50)).toBe(30);
    expect(ab.energy).toBe(100);
  });
});
