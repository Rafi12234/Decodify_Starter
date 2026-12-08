import { describe, expect, it } from 'vitest';
import { GameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { validateLevel } from '@/utils/validateLevel';

describe('GameState retry snapshot & death tracking', () => {
  it('restores chapter-start coins/score on retry while keeping decremented lives', () => {
    const state = new GameState();
    state.startRun('1-1');
    state.addCoin();
    state.addScore(100);
    expect(state.coins).toBe(1);
    expect(state.score).toBe(110);

    // Die and retry same level: coins & score reset to chapter baseline (0, 0), lives = 2
    expect(state.loseLife('hazard')).toBe(true);
    expect(state.lives).toBe(2);
    expect(state.chapterDeaths).toBe(1);

    state.startLevel('1-1');
    expect(state.coins).toBe(0);
    expect(state.score).toBe(0);
    expect(state.lives).toBe(2);

    // Complete level 1-1 and advance to 1-2: new totals are preserved
    state.addCoin();
    state.commitChapterComplete();
    state.startLevel('1-2');
    expect(state.coins).toBe(1);
    expect(state.score).toBe(10);
  });
});

describe('InputManager touch edge triggers', () => {
  it('consumes each new action intent once and clears transient state', () => {
    input.clearTransient();
    input.setTouch('interact', true);
    expect(input.consumeInteract()).toBe(true);
    expect(input.consumeInteract()).toBe(false);
    input.setTouch('interact', false);

    input.setTouch('melee', true);
    input.setTouch('blast', true);
    input.setTouch('gravity', true);
    input.setTouch('hint', true);
    input.clearTransient();
    expect(input.consumeMelee()).toBe(false);
    expect(input.consumeBlast()).toBe(false);
    expect(input.consumeGravity()).toBe(false);
    expect(input.consumeHint()).toBe(false);
    input.setTouch('melee', false);
    input.setTouch('blast', false);
    input.setTouch('gravity', false);
    input.setTouch('hint', false);
  });
});

describe('validateLevel campaign mission rules', () => {
  it('validates a well-formed campaign mission level', () => {
    const { errors, warnings } = validateLevel({
      id: '1-1',
      world: 1,
      name: 'Chapter 1',
      playerStart: { x: 1, y: 1 },
      legend: { '#': 'solid' },
      map: ['########', '#......#', '#......#', '########'],
      objects: [
        { type: 'goal', x: 6, y: 2 },
        { type: 'npc.captive', id: 'l1-mira', name: 'Mira', x: 3, y: 2 },
      ],
      mission: {
        chapter: 1,
        timerSeconds: 180,
        timerStart: 'level-start',
        rescueIds: ['l1-mira'],
      },
    });
    expect(errors).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it('rejects missing captive spawn for mission rescueId', () => {
    const { errors } = validateLevel({
      id: '1-1',
      world: 1,
      name: 'Broken',
      playerStart: { x: 1, y: 1 },
      legend: { '#': 'solid' },
      map: ['#####', '#...#', '#...#', '#####'],
      objects: [{ type: 'goal', x: 3, y: 2 }],
      mission: {
        chapter: 1,
        rescueIds: ['l1-missing'],
      },
    });
    expect(errors.join('\n')).toContain('l1-missing');
  });
});
