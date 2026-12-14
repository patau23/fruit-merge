export type GameState = 'playing' | 'gameOver';

/** Everything the HUD needs to render its initial state. */
export interface HudState {
  readonly score: number;
  /** Line under the score: the record in classic mode, the height in the tower. */
  readonly info: string;
  readonly nextLevel: number;
}

export interface GameOverResult {
  readonly score: number;
  readonly best: number;
  readonly isNewRecord: boolean;
}
