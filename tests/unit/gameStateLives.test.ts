import { afterEach, describe, expect, it } from 'vitest';
import { gameState } from '../../src/systems/GameState';
import { bus } from '../../src/core/EventBus';

afterEach(() => gameState.reset());

describe('development extra lives', () => {
  it('adds one life per call without a three-life cap and emits the new count', () => {
    gameState.startRun('1-1');
    const counts: number[] = [];
    const off = bus.on('lives:changed', ({ lives }) => counts.push(lives));
    try {
      for (let i = 0; i < 20; i++) gameState.addLife();
      expect(gameState.lives).toBe(23);
      expect(counts).toEqual(Array.from({ length: 20 }, (_, i) => i + 4));
      expect(gameState.loseLife()).toBe(true);
      expect(gameState.lives).toBe(22);
      gameState.startLevel('1-1');
      expect(gameState.lives).toBe(22);
      gameState.startLevel('1-2');
      expect(gameState.lives).toBe(22);
      gameState.startRun('1-1');
      expect(gameState.lives).toBe(3);
    } finally {
      off();
    }
  });
});
