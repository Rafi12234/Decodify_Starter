import {describe,it,expect} from 'vitest';
import {MissionSystem} from '../../src/systems/MissionSystem';
const make=()=>new MissionSystem({timerSeconds:180,timerStart:'level-start',rescueIds:['a','b','c','d']});
describe('rescue mission',()=>{
  it('requires all four unique rescues',()=>{const m=make();expect(m.canExit()).toBe(false);expect(m.rescue('bad')).toBe(false);expect(m.rescue('a')).toBe(true);expect(m.rescue('a')).toBe(false);for(const id of ['b','c','d'])expect(m.rescue(id)).toBe(true);expect(m.canExit()).toBe(true);});
  it('expires using active elapsed time',()=>{const m=make();m.tick(1001);expect(m.snapshot().remainingSeconds).toBe(179);m.tick(200000);expect(m.expired).toBe(true);expect(m.snapshot().remainingSeconds).toBe(0);expect(m.rescue('a')).toBe(false);expect(m.canExit()).toBe(false);});
});
