import { describe, expect, it } from 'vitest';

import { GAME_HEIGHT } from '@/game/constants/display';
import { getFruit, MAX_FRUIT_LEVEL } from '@/game/constants/fruits';
import { PILE_SCREEN_Y, REST_TIME_MS } from '@/game/constants/tower';
import {
  classifyFruit,
  followViewTop,
  type ZoneSubject,
  zoneLines,
} from '@/game/systems/tower/zones';

const lines = zoneLines(-1000);

function fruit(top: number, overrides: Partial<ZoneSubject> = {}): ZoneSubject {
  return { top, isFrozen: false, isMerging: false, restingMs: 0, ...overrides };
}

describe('zoneLines', () => {
  it('orders the borders from the screen bottom downwards', () => {
    expect(lines.viewBottom).toBe(-1000 + GAME_HEIGHT);
    expect(lines.freeze).toBeGreaterThan(lines.viewBottom);
    expect(lines.forceFreeze).toBeGreaterThan(lines.freeze);
    expect(lines.archive).toBeGreaterThan(lines.forceFreeze);
  });

  it('keeps frozen fruits out of reach of anything even partly on screen', () => {
    // A fruit whose top is on screen reaches at most one diameter below the screen bottom.
    const largestDiameter = getFruit(MAX_FRUIT_LEVEL).radius * 2;
    expect(lines.freeze - lines.viewBottom).toBeGreaterThan(largestDiameter);
  });
});

describe('classifyFruit', () => {
  it('keeps everything above the freeze line, however long it rests', () => {
    expect(classifyFruit(fruit(lines.viewBottom - 10, { restingMs: 99999 }), lines)).toBe('keep');
    expect(classifyFruit(fruit(lines.freeze - 1, { restingMs: 99999 }), lines)).toBe('keep');
  });

  it('freezes a resting fruit below the freeze line', () => {
    expect(classifyFruit(fruit(lines.freeze + 1, { restingMs: REST_TIME_MS }), lines)).toBe(
      'freeze',
    );
  });

  it('waits for a moving fruit to rest, unless it is deep enough', () => {
    expect(classifyFruit(fruit(lines.freeze + 1), lines)).toBe('keep');
    expect(classifyFruit(fruit(lines.forceFreeze + 1), lines)).toBe('freeze');
  });

  it('does not freeze a fruit twice', () => {
    const frozen = fruit(lines.freeze + 10, { isFrozen: true, restingMs: REST_TIME_MS });
    expect(classifyFruit(frozen, lines)).toBe('keep');
  });

  it('archives anything below the archive line, frozen or not', () => {
    expect(classifyFruit(fruit(lines.archive + 1, { isFrozen: true }), lines)).toBe('archive');
    expect(classifyFruit(fruit(lines.archive + 1), lines)).toBe('archive');
  });

  it('never touches a fruit in the middle of a merge', () => {
    expect(classifyFruit(fruit(lines.archive + 1, { isMerging: true }), lines)).toBe('keep');
  });
});

describe('followViewTop', () => {
  it('stays put while nothing has settled', () => {
    expect(followViewTop(-200, null, 16)).toBe(-200);
  });

  it('never moves down', () => {
    expect(followViewTop(-200, 700, 16)).toBe(-200);
  });

  it('moves up smoothly towards the tower top', () => {
    const target = -100 - PILE_SCREEN_Y;
    const next = followViewTop(0, -100, 16);
    expect(next).toBeLessThan(0);
    expect(next).toBeGreaterThan(target);
  });

  it('eventually reaches the target exactly', () => {
    let viewTop = 0;
    for (let i = 0; i < 600; i++) {
      viewTop = followViewTop(viewTop, -100, 16);
    }
    expect(viewTop).toBe(-100 - PILE_SCREEN_Y);
  });
});
