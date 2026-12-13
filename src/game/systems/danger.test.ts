import { describe, expect, it } from 'vitest';

import { type DangerSubject, updateDanger } from '@/game/systems/danger';

const options = { lineY: 100, graceMs: 1000, limitMs: 2000 };

function subject(top: number, spawnedAt = 0, isMerging = false): DangerSubject {
  return { top, spawnedAt, isMerging, timeAboveLine: 0 };
}

describe('updateDanger', () => {
  it('is safe when every fruit is below the line', () => {
    expect(updateDanger([subject(150), subject(300)], 5000, 16, options)).toBe(0);
  });

  it('ignores fruits that are still falling in (grace period)', () => {
    const fresh = subject(50, 4500);
    expect(updateDanger([fresh], 5000, 16, options)).toBe(0);
    expect(fresh.timeAboveLine).toBe(0);
  });

  it('ignores fruits that are about to merge', () => {
    expect(updateDanger([subject(50, 0, true)], 5000, 16, options)).toBe(0);
  });

  it('accumulates time above the line up to game over', () => {
    const fruit = subject(50);
    expect(updateDanger([fruit], 5000, 500, options)).toBe(0.25);
    expect(updateDanger([fruit], 5500, 1000, options)).toBe(0.75);
    expect(updateDanger([fruit], 6500, 1000, options)).toBe(1);
  });

  it('resets the timer once the fruit drops below the line', () => {
    const fruit = { ...subject(50), timeAboveLine: 1500 };
    expect(updateDanger([fruit], 5000, 16, options)).toBeCloseTo(0.758);
    fruit.top = 150;
    expect(updateDanger([fruit], 5016, 16, options)).toBe(0);
  });

  it('reports the most dangerous fruit', () => {
    const calm = { ...subject(50), timeAboveLine: 200 };
    const risky = { ...subject(50), timeAboveLine: 1200 };
    expect(updateDanger([calm, risky], 5000, 0, options)).toBe(0.6);
  });
});
