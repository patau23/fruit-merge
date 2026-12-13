/**
 * Events emitted on `GameScene.events` and consumed by the UIScene.
 * Payload types are listed next to each event.
 */
export const GameEvents = {
  /** `(score: number, best: number)` */
  ScoreChanged: 'score-changed',
  /** `(level: number)` */
  NextFruitChanged: 'next-fruit-changed',
  /** `(result: GameOverResult)` */
  GameOver: 'game-over',
} as const;
