import { describe, expect, it } from 'vitest';

import { getFruit, MAX_FRUIT_LEVEL } from '@/game/constants/fruits';
import { MAX_MERGE_BONUS } from '@/game/constants/gameplay';
import { type Mergeable, resolveMerge, tryReserveMerge } from '@/game/systems/merge-rules';

const fruit = (level: number, isFrozen = false): Mergeable => ({
  level,
  isFrozen,
  isMerging: false,
});

describe('tryReserveMerge', () => {
  it('reserves two equal fruits', () => {
    const a = fruit(2);
    const b = fruit(2);
    expect(tryReserveMerge(a, b)).toBe(true);
    expect(a.isMerging && b.isMerging).toBe(true);
  });

  it('ignores fruits of different levels', () => {
    const a = fruit(2);
    const b = fruit(3);
    expect(tryReserveMerge(a, b)).toBe(false);
    expect(a.isMerging || b.isMerging).toBe(false);
  });

  it('never merges a frozen fruit', () => {
    const a = fruit(3);
    const frozen = fruit(3, true);
    expect(tryReserveMerge(a, frozen)).toBe(false);
    expect(a.isMerging).toBe(false);
  });

  it('ignores a fruit paired with itself', () => {
    const a = fruit(1);
    expect(tryReserveMerge(a, a)).toBe(false);
  });

  it('lets a fruit touching two equal fruits take part in only one merge', () => {
    const [a, b, c] = [fruit(4), fruit(4), fruit(4)];
    const pairs = [
      [a, b],
      [a, c],
      [b, c],
    ] as const;
    const merged = pairs.filter(([x, y]) => tryReserveMerge(x, y));
    expect(merged).toEqual([[a, b]]);
    expect(c.isMerging).toBe(false);
  });
});

describe('resolveMerge', () => {
  it('upgrades to the next level and awards its points', () => {
    expect(resolveMerge(0)).toEqual({ kind: 'upgrade', level: 1, points: getFruit(1).score });
  });

  it('makes two of the largest fruits vanish with a bonus', () => {
    expect(resolveMerge(MAX_FRUIT_LEVEL)).toEqual({ kind: 'vanish', points: MAX_MERGE_BONUS });
  });
});
