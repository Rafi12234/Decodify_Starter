import { describe, expect, it } from 'vitest';
import { MissionSystem, SCORE_VALUES } from '@/systems/MissionSystem';

describe('MissionSystem', () => {
  it('allows immediate exit for legacy levels without mission config', () => {
    const m = new MissionSystem({ id: '1-1', name: 'Legacy' });
    expect(m.canExit()).toBe(true);
    expect(m.hasTimer).toBe(false);
    expect(m.missingObjectives()).toEqual([]);
  });

  it('enforces idempotent rescues and unlocks exit only after all captives are freed', () => {
    const m = new MissionSystem({
      id: '1-1',
      name: 'The Beginning of Chaos',
      mission: {
        chapter: 1,
        timerSeconds: 180,
        timerStart: 'level-start',
        rescueIds: ['l1-mira', 'l1-rowan', 'l1-luma', 'l1-keeper'],
      },
    });

    expect(m.isTimerActive).toBe(true);
    expect(m.timerRemainingMs).toBe(180_000);
    expect(m.canExit()).toBe(false);

    expect(m.rescue('l1-mira')).toBe(true);
    expect(m.rescue('l1-mira')).toBe(false); // idempotent
    expect(m.snapshot().rescued).toEqual(['l1-mira']);
    expect(m.canExit()).toBe(false);

    m.rescue('l1-rowan');
    m.rescue('l1-luma');
    expect(m.canExit()).toBe(false);

    m.rescue('l1-keeper');
    expect(m.canExit()).toBe(true);
  });

  it('starts city-entry timer only when startTimer() is called and expires exactly once', () => {
    const m = new MissionSystem({
      id: '1-2',
      name: 'City of Flames',
      mission: {
        chapter: 2,
        timerSeconds: 10,
        timerStart: 'city-entry',
        requiredWeaponIds: ['guardian-blade', 'energy-blaster'],
        crystalRequired: true,
      },
    });

    expect(m.isTimerActive).toBe(false);
    expect(m.tick(5000)).toBe(false);
    expect(m.timerRemainingMs).toBe(10_000);

    expect(m.startTimer()).toBe(true);
    expect(m.startTimer()).toBe(false); // already active
    expect(m.tick(6000)).toBe(false);
    expect(m.timerRemainingMs).toBe(4000);

    expect(m.tick(5000)).toBe(true); // expired on this tick
    expect(m.timerRemainingMs).toBe(0);
    expect(m.isTimerExpired).toBe(true);
    expect(m.tick(1000)).toBe(false); // never fires twice
  });

  it('starts reactor timer on unlockGravity and claims time bonus once', () => {
    const m = new MissionSystem({
      id: '1-3',
      name: 'Gravity Awakening',
      mission: {
        chapter: 3,
        timerSeconds: 240,
        timerStart: 'reactor',
        gravityRequired: true,
        fragmentIds: ['f1', 'f2', 'f3'],
        switchIds: ['s1', 's2'],
      },
    });

    expect(m.isTimerActive).toBe(false);
    expect(m.unlockGravity()).toBe(true);
    expect(m.isTimerActive).toBe(true);

    m.tick(40_000); // 200s remaining
    m.pauseTimer();
    m.tick(10_000);
    expect(m.timerRemainingMs).toBe(200_000);

    expect(m.claimTimeBonus()).toBe(200 * SCORE_VALUES.timeBonusPerSec);
    expect(m.claimTimeBonus()).toBe(0); // once only
  });

  it('checks Chapter 4 boss, core, switches, and Keeper rescue before exit', () => {
    const m = new MissionSystem({
      id: '1-4',
      name: 'Final Reckoning',
      mission: {
        chapter: 4,
        rescueIds: ['l4-keeper'],
        switchIds: ['s1', 's2', 's3'],
        bossRequired: true,
        coreRequired: true,
      },
    });

    m.rescue('l4-keeper');
    m.activateSwitch('s1');
    m.activateSwitch('s2');
    m.activateSwitch('s3');
    expect(m.canExit()).toBe(false);

    m.markBossDefeated();
    expect(m.canExit()).toBe(false);

    m.neutralizeCore();
    expect(m.canExit()).toBe(true);
  });
});
