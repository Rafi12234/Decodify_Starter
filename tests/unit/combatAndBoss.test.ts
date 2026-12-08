import { describe, expect, it } from 'vitest';
import { AbilityManager } from '@/systems/AbilityManager';
import { COMBAT_CONFIG, CombatController } from '@/systems/CombatSystem';
import { BOSS_CONFIG, BossStateMachine, computeBossPhase } from '@/entities/boss/BossStateMachine';

describe('CombatController', () => {
  it('gates blade and blaster behind ability unlocks and enforces cooldowns', () => {
    const abilities = AbilityManager.forChapter(1);
    const combat = new CombatController();

    expect(combat.tryStartMelee(abilities, 1000)).toBe(false);
    expect(combat.tryFireBlast(abilities, 1000)).toBe(false);

    abilities.unlockWeapon('guardian-blade');
    abilities.unlockWeapon('energy-blaster');

    expect(combat.tryStartMelee(abilities, 1000)).toBe(true);
    expect(combat.tryStartMelee(abilities, 1100)).toBe(false); // cooldown
    expect(combat.getMeleePhase(1010)).toBe('anticipation');
    expect(combat.getMeleePhase(1000 + COMBAT_CONFIG.bladeAnticipationMs + 10)).toBe('impact');

    // One hit per target per swing
    const target = { id: 'goblin-1' };
    const impactTime = 1000 + COMBAT_CONFIG.bladeAnticipationMs + 20;
    expect(combat.registerMeleeHit(target, impactTime)).toBe(true);
    expect(combat.registerMeleeHit(target, impactTime + 10)).toBe(false);

    // Blaster consumes energy and enforces cooldown
    const beforeEnergy = abilities.energy;
    expect(combat.tryFireBlast(abilities, 1000)).toBe(true);
    expect(abilities.energy).toBe(beforeEnergy - COMBAT_CONFIG.blasterCost);
    expect(combat.tryFireBlast(abilities, 1200)).toBe(false);
    expect(combat.tryFireBlast(abilities, 1000 + COMBAT_CONFIG.blasterCooldownMs)).toBe(true);
  });
});

describe('BossStateMachine', () => {
  it('computes 3 phases at 66% and 33% HP thresholds', () => {
    expect(computeBossPhase(1000, 1000)).toBe(1);
    expect(computeBossPhase(670, 1000)).toBe(1);
    expect(computeBossPhase(660, 1000)).toBe(2);
    expect(computeBossPhase(340, 1000)).toBe(2);
    expect(computeBossPhase(330, 1000)).toBe(3);
    expect(computeBossPhase(0, 1000)).toBe(3);
  });

  it('cycles intro -> telegraph -> attack -> recover and only takes damage while vulnerable', () => {
    const fsm = new BossStateMachine(1000);
    expect(fsm.state).toBe('idle');
    expect(fsm.applyDamage(100).applied).toBe(false);

    expect(fsm.startFight()).toBe(true);
    expect(fsm.state).toBe('intro');

    fsm.tick(BOSS_CONFIG.introMs);
    expect(fsm.state).toBe('telegraph');
    expect(fsm.isVulnerable).toBe(false);
    expect(fsm.applyDamage(100).applied).toBe(false);

    fsm.tick(BOSS_CONFIG.phaseTimings[1].telegraphMs);
    expect(fsm.state).toBe('attack');
    expect(fsm.isVulnerable).toBe(false);

    fsm.tick(BOSS_CONFIG.phaseTimings[1].attackMs);
    expect(fsm.state).toBe('recover');
    expect(fsm.isVulnerable).toBe(true);

    // Damage during recovery triggers phase transitions and eventual defeat
    const hit1 = fsm.applyDamage(400);
    expect(hit1.applied).toBe(true);
    expect(hit1.hp).toBe(600);
    expect(hit1.phase).toBe(2);
    expect(hit1.phaseChanged).toBe(true);

    const hit2 = fsm.applyDamage(300);
    expect(hit2.phase).toBe(3);
    expect(hit2.phaseChanged).toBe(true);

    const killHit = fsm.applyDamage(500);
    expect(killHit.defeated).toBe(true);
    expect(fsm.state).toBe('defeated');
    expect(fsm.isAlive).toBe(false);
  });
});
