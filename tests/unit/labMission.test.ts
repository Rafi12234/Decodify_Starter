import { describe, expect, it } from 'vitest';
import { MissionSystem } from '../../src/systems/MissionSystem';
const make=()=>new MissionSystem({timerSeconds:240,timerStart:'reactor',rescueIds:[],requiredWeaponIds:['guardian-blade','energy-blaster'],fragmentIds:['f1','f2','f3'],switchIds:['s1','s2']});
describe('gravity laboratory mission',()=>{
  it('inherits weapons, but waits for reactor before starting clock',()=>{
    const m=make();m.tick(10000);expect(m.snapshot().remainingSeconds).toBe(240);expect(m.energy).toBe(100);expect(m.gravityUnlocked).toBe(false);expect(m.activateSwitch('s1')).toBe(false);expect(m.collectFragment('f1')).toBe(false);
    expect(m.activateReactor()).toBe(true);expect(m.activateReactor()).toBe(false);m.tick(1001);expect(m.snapshot().remainingSeconds).toBe(239);
  });
  it('requires two unique switches and three fragments',()=>{
    const m=make();m.activateReactor();expect(m.activateSwitch('s1')).toBe(true);expect(m.activateSwitch('s1')).toBe(false);
    for(const id of ['f1','f2','f3']) expect(m.collectFragment(id)).toBe(true);
    expect(m.canExit()).toBe(false);m.activateSwitch('s2');expect(m.canExit()).toBe(true);m.tick(240000);expect(m.canExit()).toBe(false);
    expect(make().snapshot()).toMatchObject({gravityUnlocked:false, switches:0, fragments:0,remainingSeconds:240});
  });
});
