import {describe,it,expect} from 'vitest';
import {SaveManager} from '../../src/systems/SaveManager';
describe('new chapters on old saves',()=>{it('unlocks only successors of completed levels',()=>{const s=new SaveManager(null);s.recordBest('1-2',{coins:32,score:2120});s.reconcileCompleted(['1-1','1-2','1-3','1-4']);expect(s.isUnlocked('1-3')).toBe(true);expect(s.isUnlocked('1-4')).toBe(false);expect(s.bestFor('1-2')?.score).toBe(2120);s.recordBest('1-3',{coins:1,score:100});s.reconcileCompleted(['1-1','1-2','1-3','1-4']);expect(s.isUnlocked('1-4')).toBe(true);});});
