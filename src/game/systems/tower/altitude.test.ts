import { describe, expect, it } from 'vitest';

import { ALTITUDE_TINT, STARS_FADE_IN } from '@/game/constants/tower';
import { altitudeTint, starsAlpha } from '@/game/systems/tower/altitude';

describe('altitudeTint', () => {
  it('is transparent on the ground', () => {
    expect(altitudeTint(0).alpha).toBe(0);
  });

  it('matches the configured stops exactly', () => {
    for (const stop of ALTITUDE_TINT.slice(1)) {
      expect(altitudeTint(stop.meters)).toEqual({ color: stop.color, alpha: stop.alpha });
    }
  });

  it('only gets darker with altitude', () => {
    let previous = 0;
    for (let meters = 0; meters <= 200; meters += 5) {
      const { alpha } = altitudeTint(meters);
      expect(alpha).toBeGreaterThanOrEqual(previous);
      previous = alpha;
    }
  });
});

describe('starsAlpha', () => {
  it('fades the stars in between the configured heights', () => {
    expect(starsAlpha(0)).toBe(0);
    expect(starsAlpha(STARS_FADE_IN.fromMeters)).toBe(0);
    expect(starsAlpha((STARS_FADE_IN.fromMeters + STARS_FADE_IN.toMeters) / 2)).toBeCloseTo(0.5);
    expect(starsAlpha(STARS_FADE_IN.toMeters + 100)).toBe(1);
  });
});
