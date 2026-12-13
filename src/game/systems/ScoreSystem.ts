import { STORAGE_KEYS } from '@/game/constants/gameplay';
import type { GameOverResult } from '@/game/types/game';
import { browserStorage, type KeyValueStorage } from '@/game/utils/storage';

/** Current score and the persisted best score. Contains no Phaser code. */
export class ScoreSystem {
  private currentScore = 0;
  private readonly savedBest: number;

  constructor(private readonly storage: KeyValueStorage = browserStorage) {
    const stored = Number(storage.get(STORAGE_KEYS.bestScore));
    this.savedBest = Number.isFinite(stored) && stored > 0 ? Math.floor(stored) : 0;
  }

  get score(): number {
    return this.currentScore;
  }

  /** Best score including the current game, so the HUD can show a record being beaten live. */
  get best(): number {
    return Math.max(this.savedBest, this.currentScore);
  }

  add(points: number): void {
    if (points < 0 || !Number.isFinite(points)) {
      throw new RangeError(`Invalid number of points: ${String(points)}`);
    }
    this.currentScore += points;
  }

  /** Ends the game: persists the record if it was beaten. */
  finish(): GameOverResult {
    const isNewRecord = this.currentScore > this.savedBest;
    if (isNewRecord) {
      this.storage.set(STORAGE_KEYS.bestScore, String(this.currentScore));
    }
    return { score: this.currentScore, best: this.best, isNewRecord };
  }
}
