import { describe, expect, it } from 'vitest';

import { STORAGE_KEYS } from '@/game/constants/gameplay';
import { ScoreSystem } from '@/game/systems/ScoreSystem';
import type { KeyValueStorage } from '@/game/utils/storage';

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & {
  data: Record<string, string>;
} {
  const data = { ...initial };
  return {
    data,
    get: (key) => data[key] ?? null,
    set: (key, value) => {
      data[key] = value;
    },
    remove: (key) => {
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
      delete data[key];
    },
  };
}

describe('ScoreSystem', () => {
  it('starts at zero and loads the saved record', () => {
    const score = new ScoreSystem(memoryStorage({ [STORAGE_KEYS.bestScore]: '120' }));
    expect(score.score).toBe(0);
    expect(score.best).toBe(120);
  });

  it('treats a corrupted record as zero', () => {
    const score = new ScoreSystem(memoryStorage({ [STORAGE_KEYS.bestScore]: 'oops' }));
    expect(score.best).toBe(0);
  });

  it('shows the record being beaten live', () => {
    const score = new ScoreSystem(memoryStorage({ [STORAGE_KEYS.bestScore]: '10' }));
    score.add(6);
    expect(score.best).toBe(10);
    score.add(6);
    expect(score.best).toBe(12);
  });

  it('saves a new record when the game ends', () => {
    const storage = memoryStorage({ [STORAGE_KEYS.bestScore]: '10' });
    const score = new ScoreSystem(storage);
    score.add(15);
    expect(score.finish()).toEqual({ score: 15, best: 15, isNewRecord: true });
    expect(storage.data[STORAGE_KEYS.bestScore]).toBe('15');
  });

  it('keeps the old record when it was not beaten', () => {
    const storage = memoryStorage({ [STORAGE_KEYS.bestScore]: '50' });
    const score = new ScoreSystem(storage);
    score.add(15);
    expect(score.finish()).toEqual({ score: 15, best: 50, isNewRecord: false });
    expect(storage.data[STORAGE_KEYS.bestScore]).toBe('50');
  });

  it('rejects negative points', () => {
    expect(() => {
      new ScoreSystem(memoryStorage()).add(-1);
    }).toThrow(RangeError);
  });
});
