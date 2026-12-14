/** Minimum delay between two drops. */
export const DROP_COOLDOWN_MS = 450;

/** Speed of the aim when moved with the keyboard, in game units per second. */
export const KEYBOARD_AIM_SPEED = 420;

/** Time a fruit may stay above the danger line before the game is lost. */
export const GAME_OVER_DELAY_MS = 2500;

/** Freshly dropped or merged fruits are ignored by the danger check for this long. */
export const DANGER_GRACE_MS = 1200;

/** Duration of the "grow" animation of a fruit created by a merge. */
export const MERGE_GROW_MS = 140;

/** The merged fruit starts at this fraction of its size and grows to full size. */
export const MERGE_START_SCALE = 0.55;

/** Points for merging two fruits of the largest kind (both disappear). */
export const MAX_MERGE_BONUS = 150;

/** Merges at or above this level shake the camera. */
export const BIG_MERGE_LEVEL = 7;

/** Matter.js body settings shared by all fruits. */
export const FRUIT_PHYSICS = {
  restitution: 0.08,
  // High friction so fruits grip each other and the walls instead of sliding off.
  friction: 0.5,
  frictionStatic: 1,
  // Kept low: higher values make every fall feel floaty. Rolling is damped separately.
  frictionAir: 0.01,
  density: 0.001,
} as const;

/**
 * Rolling resistance: share of a fruit's spin removed every physics step. Circles in
 * Matter.js otherwise roll almost forever, which reads as fruits "sliding" around the pile.
 */
export const ROLLING_DAMPING = 0.06;

/** Friction of the container walls and floor. */
export const WALL_FRICTION = 0.6;

/**
 * The small "pop" of a merge that pushes nearby fruits away.
 * Speeds are in game units per physics step (~16.7 ms); distances are in game units.
 */
export const MERGE_BLAST = {
  /** Reach beyond the edge of the merge: `reach + radius * reachPerRadius`. */
  reach: 6,
  reachPerRadius: 0.35,
  /** Kick for a fruit touching the merge: `baseSpeed + level * speedPerLevel`. */
  baseSpeed: 3.6,
  speedPerLevel: 1.5,
  /** Upward kicks are softened so a merge cannot throw fruits over the rim. */
  upwardFactor: 0.55,
  /** Upper bound of a single kick. */
  maxSpeed: 21,
} as const;

/** Keys of game-wide values kept in Phaser's `game.registry`, shared by all scenes. */
export const REGISTRY_KEYS = {
  /**
   * Whether sound is muted. Kept here because Phaser's `sound.mute` getter reads the
   * Web Audio gain value, which is stale right after a change and while audio is locked.
   */
  muted: 'muted',
} as const;

export const STORAGE_KEYS = {
  bestScore: 'fruit-merge:best-score',
  muted: 'fruit-merge:muted',
  tower: 'fruit-merge:tower',
} as const;
