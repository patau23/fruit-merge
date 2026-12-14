/**
 * Events emitted on a play scene's `events` emitter and consumed by the UIScene.
 * Payload types are listed next to each event.
 */
export const GameEvents = {
  /** `(score: number)` */
  ScoreChanged: 'score-changed',
  /** `(info: string)` — the line under the score: record in classic mode, height in the tower. */
  InfoChanged: 'info-changed',
  /** `(level: number)` */
  NextFruitChanged: 'next-fruit-changed',
  /** `(result: GameOverResult)` — classic mode only. */
  GameOver: 'game-over',
} as const;
