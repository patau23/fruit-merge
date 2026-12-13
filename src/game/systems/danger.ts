/** Minimal shape needed to track whether a fruit sticks out of the container. */
export interface DangerSubject {
  readonly top: number;
  readonly spawnedAt: number;
  readonly isMerging: boolean;
  timeAboveLine: number;
}

export interface DangerOptions {
  readonly lineY: number;
  /** Ignore subjects younger than this (they are still falling into the container). */
  readonly graceMs: number;
  /** Time above the line after which the game is lost. */
  readonly limitMs: number;
}

/**
 * Advances every subject's "time above the line" timer and returns the danger level:
 * 0 = safe, 1 = the game is lost. Timers reset as soon as a fruit drops below the line.
 */
export function updateDanger(
  subjects: Iterable<DangerSubject>,
  now: number,
  deltaMs: number,
  options: DangerOptions,
): number {
  let danger = 0;
  for (const subject of subjects) {
    const isEligible = !subject.isMerging && now - subject.spawnedAt >= options.graceMs;
    if (isEligible && subject.top < options.lineY) {
      subject.timeAboveLine += deltaMs;
    } else {
      subject.timeAboveLine = 0;
    }
    danger = Math.max(danger, subject.timeAboveLine / options.limitMs);
  }
  return Math.min(1, danger);
}
