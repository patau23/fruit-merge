import { describe, expect, it } from 'vitest';

import {
  archiveRecord,
  parseTowerSave,
  serializeTower,
  totalFruitCount,
  type TowerSave,
} from '@/game/systems/tower/save';

const save: TowerSave = {
  score: 120,
  maxHeight: 812.34,
  viewTop: -540.123,
  currentLevel: 2,
  nextLevel: 0,
  fruits: [
    { level: 3, x: 100.04, y: 200.06, angle: 1.23456, frozen: false },
    { level: 7, x: 300, y: 900, angle: 0, frozen: true },
  ],
  archive: [...archiveRecord(1, 50.55, 1500.44, 0.5), ...archiveRecord(10, 240, 1700, 3.14159)],
};

describe('tower save', () => {
  it('survives a round trip (with rounding)', () => {
    const parsed = parseTowerSave(serializeTower(save));
    expect(parsed).not.toBeNull();
    expect(parsed?.score).toBe(120);
    expect(parsed?.viewTop).toBe(-540.1);
    expect(parsed?.fruits[0]).toEqual({ level: 3, x: 100, y: 200.1, angle: 1.235, frozen: false });
    expect(parsed?.fruits[1]?.frozen).toBe(true);
    expect(parsed?.archive).toEqual([1, 50.6, 1500.4, 0.5, 10, 240, 1700, 3.142]);
  });

  it('counts both live and archived fruits', () => {
    expect(totalFruitCount(save)).toBe(4);
  });

  it('returns null when there is no save', () => {
    expect(parseTowerSave(null)).toBeNull();
  });

  it.each([
    ['not JSON', '{oops'],
    ['wrong version', JSON.stringify({ ...JSON.parse(serializeTower(save)), version: 99 })],
    ['unknown fruit level', serializeTower({ ...save, currentLevel: 42 })],
    ['broken archive', JSON.stringify({ ...JSON.parse(serializeTower(save)), archive: [1, 2, 3] })],
    [
      'broken fruit',
      JSON.stringify({ ...JSON.parse(serializeTower(save)), fruits: [{ level: 1, x: 'a' }] }),
    ],
  ])('rejects corrupted data: %s', (_name, json) => {
    expect(parseTowerSave(json)).toBeNull();
  });
});
