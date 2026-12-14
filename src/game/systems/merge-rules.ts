import { getFruit, MAX_FRUIT_LEVEL } from '@/game/constants/fruits';
import { MAX_MERGE_BONUS } from '@/game/constants/gameplay';

/** Minimal shape needed to decide whether two objects can merge. */
export interface Mergeable {
  readonly level: number;
  /** Frozen fruits (tower mode) are part of the static floor and never merge. */
  readonly isFrozen: boolean;
  isMerging: boolean;
}

/**
 * Checks whether two touching fruits can merge and, if so, reserves both of them.
 * A fruit can touch several equal fruits in the same physics step; reserving it
 * (`isMerging = true`) guarantees it takes part in only one merge.
 */
export function tryReserveMerge(a: Mergeable, b: Mergeable): boolean {
  if (a === b || a.level !== b.level || a.isMerging || b.isMerging || a.isFrozen || b.isFrozen) {
    return false;
  }
  a.isMerging = true;
  b.isMerging = true;
  return true;
}

export type MergeOutcome =
  | { readonly kind: 'upgrade'; readonly level: number; readonly points: number }
  | { readonly kind: 'vanish'; readonly points: number };

/** What happens when two fruits of `level` merge. */
export function resolveMerge(level: number): MergeOutcome {
  if (level >= MAX_FRUIT_LEVEL) {
    // Two of the largest fruit: both disappear and free up a lot of space.
    return { kind: 'vanish', points: MAX_MERGE_BONUS };
  }
  const next = getFruit(level + 1);
  return { kind: 'upgrade', level: next.level, points: next.score };
}
