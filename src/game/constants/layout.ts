import { GAME_HEIGHT, GAME_WIDTH } from '@/game/constants/display';

/** Inner bounds of the container fruits are dropped into. */
export const CONTAINER = {
  left: 24,
  right: GAME_WIDTH - 24,
  top: 220,
  bottom: GAME_HEIGHT - 26,
} as const;

export const CONTAINER_WIDTH = CONTAINER.right - CONTAINER.left;

/** Physical walls are thick so fast fruits cannot tunnel through them. */
export const WALL_THICKNESS = 80;

/** Walls continue invisibly above the container so fruits cannot spill out. */
export const WALL_TOP = -400;

/** Height at which the held fruit hangs before being dropped. */
export const DROP_Y = 168;

/** A fruit whose top stays above this line for too long ends the game. */
export const DANGER_LINE_Y = CONTAINER.top;
