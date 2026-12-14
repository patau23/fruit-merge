import { describe, expect, it } from 'vitest';

import { MERGE_BLAST } from '@/game/constants/gameplay';
import { blastKick, blastReach } from '@/game/systems/blast';

const source = { x: 0, y: 0, radius: 30, level: 3 };

describe('blastKick', () => {
  it('pushes a touching neighbour directly away from the merge', () => {
    const kick = blastKick(source, { x: 50, y: 0, radius: 20 });
    expect(kick).not.toBeNull();
    expect(kick?.x).toBeGreaterThan(0);
    expect(kick?.y).toBeCloseTo(0);
  });

  it('ignores fruits beyond the reach', () => {
    const far = 30 + 20 + blastReach(30) + 1;
    expect(blastKick(source, { x: far, y: 0, radius: 20 })).toBeNull();
  });

  it('fades with distance', () => {
    const near = blastKick(source, { x: 52, y: 0, radius: 20 });
    const far = blastKick(source, { x: 60, y: 0, radius: 20 });
    expect(far?.x).toBeLessThan(near?.x ?? 0);
  });

  it('pushes harder and further for bigger merges', () => {
    const target = { x: 0, y: 0, radius: 20 };
    const small = blastKick({ ...source, level: 1 }, { ...target, x: 50 });
    const big = blastKick({ ...source, level: 8 }, { ...target, x: 50 });
    expect(big?.x).toBeGreaterThan(small?.x ?? 0);
    expect(blastReach(90)).toBeGreaterThan(blastReach(20));
  });

  it('pushes big neighbours less than small ones', () => {
    const small = blastKick(source, { x: 45, y: 0, radius: 15 });
    const big = blastKick(source, { x: 90, y: 0, radius: 60 });
    expect(big?.x).toBeLessThan(small?.x ?? 0);
  });

  it('softens upward kicks', () => {
    const up = blastKick(source, { x: 0, y: -50, radius: 20 });
    const down = blastKick(source, { x: 0, y: 50, radius: 20 });
    expect(Math.abs(up?.y ?? 0)).toBeCloseTo((down?.y ?? 0) * MERGE_BLAST.upwardFactor);
  });

  it('never exceeds the maximum speed', () => {
    const kick = blastKick({ ...source, level: 100 }, { x: 50, y: 0, radius: 20 });
    expect(Math.hypot(kick?.x ?? 0, kick?.y ?? 0)).toBeLessThanOrEqual(MERGE_BLAST.maxSpeed);
  });
});
