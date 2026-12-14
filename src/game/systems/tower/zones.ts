import { GAME_HEIGHT } from '@/game/constants/display';
import {
  CAMERA_SMOOTHING_MS,
  CRUST_DEPTH,
  FORCE_FREEZE_DEPTH,
  FREEZE_MARGIN,
  PILE_SCREEN_Y,
  REST_TIME_MS,
} from '@/game/constants/tower';

/** World Y coordinates of the zone borders for a given camera position. */
export interface ZoneLines {
  readonly viewBottom: number;
  readonly freeze: number;
  readonly forceFreeze: number;
  readonly archive: number;
}

export function zoneLines(viewTop: number): ZoneLines {
  const viewBottom = viewTop + GAME_HEIGHT;
  const freeze = viewBottom + FREEZE_MARGIN;
  return {
    viewBottom,
    freeze,
    forceFreeze: freeze + FORCE_FREEZE_DEPTH,
    archive: freeze + CRUST_DEPTH,
  };
}

/** Minimal shape of a fruit for deciding its zone. */
export interface ZoneSubject {
  readonly top: number;
  readonly isFrozen: boolean;
  readonly isMerging: boolean;
  readonly restingMs: number;
}

export type ZoneAction = 'keep' | 'freeze' | 'archive';

/**
 * What to do with a fruit this frame. All actions happen strictly below the freeze line,
 * which is itself below the bottom of the screen, so the player never sees them.
 */
export function classifyFruit(fruit: ZoneSubject, lines: ZoneLines): ZoneAction {
  if (fruit.isMerging) {
    return 'keep';
  }
  if (fruit.top > lines.archive) {
    return 'archive';
  }
  if (
    !fruit.isFrozen &&
    fruit.top > lines.freeze &&
    (fruit.restingMs >= REST_TIME_MS || fruit.top > lines.forceFreeze)
  ) {
    return 'freeze';
  }
  return 'keep';
}

/**
 * Next camera top. The camera only ever moves up (towards smaller Y), following the tower top
 * smoothly, so nothing that has left the screen at the bottom can come back into view.
 */
export function followViewTop(viewTop: number, pileTop: number | null, deltaMs: number): number {
  if (pileTop === null) {
    return viewTop;
  }
  const target = pileTop - PILE_SCREEN_Y;
  if (target >= viewTop) {
    return viewTop;
  }
  const t = 1 - Math.exp(-deltaMs / CAMERA_SMOOTHING_MS);
  const next = viewTop + (target - viewTop) * t;
  // Snap when close enough, so the camera actually comes to rest.
  return Math.abs(next - target) < 0.05 ? target : next;
}
