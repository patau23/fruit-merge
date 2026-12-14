import { getFruit, MAX_FRUIT_LEVEL } from '@/game/constants/fruits';

/**
 * Tower mode: an endless container that grows upwards.
 *
 * Only the top of the tower is simulated. Fruits that leave the screen go through two
 * invisible stages, always below the bottom edge of the screen so the player never sees them:
 *
 *   visible screen  ── normal physics, merges
 *   ── view bottom ──
 *   FREEZE_MARGIN   ── still normal physics (hidden)
 *   ── freeze line ──
 *   CRUST_DEPTH     ── resting fruits become static bodies: a floor for the fruits above
 *   ── archive line ──
 *   below           ── no bodies at all, only saved data
 */

/** Game units per displayed metre of tower height. */
export const PX_PER_METER = 50;

/** The camera keeps the top of the tower at this distance from the top of the screen. */
export const PILE_SCREEN_Y = 340;

/** How quickly the camera catches up with the tower (time constant, ms). */
export const CAMERA_SMOOTHING_MS = 250;

const LARGEST_DIAMETER = getFruit(MAX_FRUIT_LEVEL).radius * 2;

/**
 * Gap between the bottom of the screen and the frozen layer. Larger than the biggest fruit,
 * so a fruit that is even partly visible can never touch a frozen one (frozen fruits don't merge).
 */
export const FREEZE_MARGIN = LARGEST_DIAMETER + 20;

/** A fruit below the freeze line is frozen once it has rested for this long... */
export const REST_TIME_MS = 600;
/** ...or immediately when it is this far below the freeze line. */
export const FORCE_FREEZE_DEPTH = 150;

/** Body speed (units per physics step) below which a fruit counts as resting. */
export const REST_SPEED = 0.12;

/** Thickness of the frozen layer kept as static bodies. */
export const CRUST_DEPTH = LARGEST_DIAMETER * 1.6;

export const FLOOR_THICKNESS = 80;

/** Ignore freshly dropped or merged fruits when measuring the tower top. */
export const SETTLE_TIME_MS = 300;

export const AUTOSAVE_INTERVAL_MS = 5000;

/**
 * Background tint by altitude, in metres of camera height.
 * The sky darkens towards night and stars fade in.
 */
export const ALTITUDE_TINT: readonly { meters: number; color: number; alpha: number }[] = [
  { meters: 0, color: 0x000000, alpha: 0 },
  { meters: 25, color: 0x0d1a4a, alpha: 0.35 },
  { meters: 70, color: 0x050816, alpha: 0.7 },
  { meters: 150, color: 0x000000, alpha: 0.85 },
];
export const STARS_FADE_IN = { fromMeters: 15, toMeters: 80 } as const;

/** Spacing of the height marks on the wall. */
export const HEIGHT_MARK_STEP_M = 5;
