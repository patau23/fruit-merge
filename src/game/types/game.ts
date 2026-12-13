export type GameState = 'playing' | 'gameOver';

/** Everything the HUD needs to render its initial state. */
export interface HudState {
  readonly score: number;
  readonly best: number;
  readonly nextLevel: number;
}

export interface GameOverResult {
  readonly score: number;
  readonly best: number;
  readonly isNewRecord: boolean;
}
