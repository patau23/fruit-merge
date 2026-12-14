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
  restitution: 0.12,
  friction: 0.12,
  frictionStatic: 0.4,
  frictionAir: 0.008,
  density: 0.001,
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
