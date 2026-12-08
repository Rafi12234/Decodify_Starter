import {afterEach,describe,it,expect} from 'vitest';
import {gameState} from '../../src/systems/GameState';
afterEach(()=>gameState.reset());
describe('final chapter bonus',()=>{
 it('grants two lives once on entering and not on retry',()=>{gameState.startRun('1-3');gameState.loseLife();gameState.startLevel('1-4');expect(gameState.lives).toBe(4);gameState.loseLife();gameState.startLevel('1-4');expect(gameState.lives).toBe(3);});
 it('starts direct final-level run with five lives',()=>{gameState.startRun('1-4');expect(gameState.lives).toBe(5);gameState.startLevel('1-4');expect(gameState.lives).toBe(5);});
});
