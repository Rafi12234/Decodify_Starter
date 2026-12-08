import {describe,it,expect} from 'vitest';
import {MissionSystem} from '../../src/systems/MissionSystem';
import {TitanFight} from '../../src/systems/TitanFight';
const mission=()=>new MissionSystem({timerSeconds:180,timerStart:'fortress',rescueIds:['l4-keeper'],switchIds:['a','b','c'],requiredWeaponIds:['guardian-blade','energy-blaster']});
describe('fortress',()=>{
 it('requires switches, rescue, boss, core; freezes timer at boss entrance',()=>{
  const m=mission();expect(m.gravityUnlocked).toBe(true);expect(m.energy).toBe(100);expect(m.rescue('l4-keeper')).toBe(false);expect(m.beginBoss()).toBe(false);
  for(const id of ['a','b','c'])expect(m.activateSwitch(id)).toBe(true);
  expect(m.rescue('l4-keeper')).toBe(true);m.tick(1000);expect(m.beginBoss()).toBe(true);m.tick(500000);
  expect(m.snapshot().remainingSeconds).toBe(179);expect(m.expired).toBe(false);expect(m.canExit()).toBe(false);
  expect(m.neutralizeCore()).toBe(false);expect(m.defeatBoss()).toBe(true);expect(m.defeatBoss()).toBe(false);expect(m.canExit()).toBe(false);
  expect(m.neutralizeCore()).toBe(true);expect(m.canExit()).toBe(true);
 });
 it('resets all final objectives on retry',()=>{expect(mission().snapshot()).toMatchObject({bossStarted:false,bossDefeated:false,coreNeutralized:false,rescued:0,switches:0,remainingSeconds:180});});
 it('only accepts damage in recovery; progresses through 3 phases and stops at zero',()=>{
  const f=new TitanFight();expect(f.damage(1000)).toBe(false);f.tick(1800);expect(f.state).toBe('telegraph');expect(f.damage(80)).toBe(false);f.tick(1200);f.tick(650);expect(f.vulnerable).toBe(true);
  f.damage(340);expect(f.phase).toBe(2);f.damage(330);expect(f.phase).toBe(3);f.damage(330);expect(f.defeated).toBe(true);expect(f.tick(100000)).toBe(false);expect(f.damage(80)).toBe(false);
 });
});
