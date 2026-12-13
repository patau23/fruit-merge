import { describe, expect, it } from 'vitest';

import { createSeededRandom, pickWeightedIndex } from '@/game/utils/random';

describe('pickWeightedIndex', () => {
  it('maps the random roll onto cumulative weights', () => {
    const weights = [1, 2, 1];
    expect(pickWeightedIndex(weights, () => 0)).toBe(0);
    expect(pickWeightedIndex(weights, () => 0.3)).toBe(1);
    expect(pickWeightedIndex(weights, () => 0.74)).toBe(1);
    expect(pickWeightedIndex(weights, () => 0.76)).toBe(2);
  });

  it('never returns an index with zero weight', () => {
    expect(pickWeightedIndex([0, 5, 0], () => 0)).toBe(1);
    expect(pickWeightedIndex([3, 0], () => 0.999999999)).toBe(0);
  });

  it('stays within bounds for many random rolls', () => {
    const random = createSeededRandom(1);
    for (let i = 0; i < 1000; i++) {
      const index = pickWeightedIndex([30, 26, 20, 14, 10], random);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(5);
    }
  });

  it('rejects weights without a positive value', () => {
    expect(() => pickWeightedIndex([0, 0])).toThrow(RangeError);
  });
});

describe('createSeededRandom', () => {
  it('is deterministic and returns values in [0, 1)', () => {
    const a = createSeededRandom(7);
    const b = createSeededRandom(7);
    for (let i = 0; i < 100; i++) {
      const value = a();
      expect(value).toBe(b());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
