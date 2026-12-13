import { describe, expect, it } from 'vitest';

import { FRUITS, getFruit, MAX_FRUIT_LEVEL, SPAWN_WEIGHTS } from '@/game/constants/fruits';
import { CONTAINER_WIDTH } from '@/game/constants/layout';

describe('fruit table', () => {
  it('stores each fruit at the index equal to its level', () => {
    FRUITS.forEach((fruit, index) => {
      expect(fruit.level).toBe(index);
    });
  });

  it('grows in size and value with every level', () => {
    for (let level = 1; level <= MAX_FRUIT_LEVEL; level++) {
      expect(getFruit(level).radius).toBeGreaterThan(getFruit(level - 1).radius);
      expect(getFruit(level).score).toBeGreaterThan(getFruit(level - 1).score);
    }
  });

  it('keeps the largest fruit narrower than half the container', () => {
    expect(getFruit(MAX_FRUIT_LEVEL).radius * 2).toBeLessThanOrEqual(CONTAINER_WIDTH / 2);
  });

  it('only spawns existing, positive-weight levels', () => {
    expect(SPAWN_WEIGHTS.length).toBeLessThanOrEqual(FRUITS.length);
    expect(SPAWN_WEIGHTS.every((weight) => weight > 0)).toBe(true);
  });

  it('rejects unknown levels', () => {
    expect(() => getFruit(-1)).toThrow(RangeError);
    expect(() => getFruit(FRUITS.length)).toThrow(RangeError);
  });
});
