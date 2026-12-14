import { ALTITUDE_TINT, STARS_FADE_IN } from '@/game/constants/tower';

export interface Tint {
  readonly color: number;
  readonly alpha: number;
}

const channel = (color: number, shift: number): number => (color >> shift) & 0xff;

function lerpColor(from: number, to: number, t: number): number {
  let result = 0;
  for (const shift of [16, 8, 0]) {
    const value = Math.round(
      channel(from, shift) + (channel(to, shift) - channel(from, shift)) * t,
    );
    result |= value << shift;
  }
  return result;
}

/** Background tint for the given altitude, interpolated between the ALTITUDE_TINT stops. */
export function altitudeTint(meters: number): Tint {
  const first = ALTITUDE_TINT[0];
  const last = ALTITUDE_TINT[ALTITUDE_TINT.length - 1];
  if (!first || !last) {
    return { color: 0, alpha: 0 };
  }
  if (meters <= first.meters) {
    return { color: first.color, alpha: first.alpha };
  }
  for (let i = 1; i < ALTITUDE_TINT.length; i++) {
    const from = ALTITUDE_TINT[i - 1];
    const to = ALTITUDE_TINT[i];
    if (from && to && meters <= to.meters) {
      const t = (meters - from.meters) / (to.meters - from.meters);
      return {
        // Fading in from a transparent stop should not drag the colour towards black.
        color: from.alpha === 0 ? to.color : lerpColor(from.color, to.color, t),
        alpha: from.alpha + (to.alpha - from.alpha) * t,
      };
    }
  }
  return { color: last.color, alpha: last.alpha };
}

export function starsAlpha(meters: number): number {
  const { fromMeters, toMeters } = STARS_FADE_IN;
  return Math.min(1, Math.max(0, (meters - fromMeters) / (toMeters - fromMeters)));
}
