import {describe,it,expect} from 'vitest';
import {MissionSystem} from '../../src/systems/MissionSystem';
const make=()=>new MissionSystem({timerSeconds:210,timerStart:'city-entry',rescueIds:['a','b','c','d','e'],requiredWeaponIds:['guardian-blade','energy-blaster'],fragmentIds:['gravity-crystal']});
describe('city mission',()=>{
 it('requires both weapons before timer starts',()=>{const m=make();m.tick(999999);expect(m.snapshot().remainingSeconds).toBe(210);expect(m.enterCity()).toBe(false);expect(m.collectWeapon('guardian-blade')).toBe(true);expect(m.enterCity()).toBe(false);expect(m.collectWeapon('energy-blaster')).toBe(true);expect(m.enterCity()).toBe(true);m.tick(1001);expect(m.snapshot().remainingSeconds).toBe(209);});
 it('requires every rescue and crystal',()=>{const m=make();m.collectWeapon('guardian-blade');m.collectWeapon('energy-blaster');m.enterCity();for(const id of ['a','b','c','d','e'])expect(m.rescue(id)).toBe(true);expect(m.canExit()).toBe(false);m.collectFragment('gravity-crystal');expect(m.canExit()).toBe(true);});
 it('spends and caps energy, resets on retry',()=>{const m=make();expect(m.spendBlast()).toBe(false);m.collectWeapon('energy-blaster');expect(m.spendBlast()).toBe(true);expect(m.energy).toBe(90);m.refill(25);expect(m.energy).toBe(100);expect(make().energy).toBe(0);});
});
