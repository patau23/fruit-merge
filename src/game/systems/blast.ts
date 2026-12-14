import { MERGE_BLAST } from '@/game/constants/gameplay';

export interface BlastSource {
  readonly x: number;
  readonly y: number;
  /**
   * Distance from the centre to the outer edge of the merge: the larger of the new fruit's
   * radius and the room the two merged fruits took up. Fruits that touched the pair are
   * therefore hit at full strength, even though the new fruit is smaller than the pair.
   */
  readonly radius: number;
  /** Level of the merge: higher levels push harder and further. */
  readonly level: number;
}

export interface BlastTarget {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

export interface Vector {
  readonly x: number;
  readonly y: number;
}

export type BlastConfig = typeof MERGE_BLAST;

/** How far beyond the edge of the merged fruit the blast reaches. */
export function blastReach(radius: number, config: BlastConfig = MERGE_BLAST): number {
  return config.reach + radius * config.reachPerRadius;
}

/**
 * Velocity change for a fruit caught by a merge blast, or null if it is out of reach.
 *
 * - Fades linearly from full strength at the edge of the merge to zero at the reach.
 * - Fruits bigger than the merged one are pushed less (`source / target` radius ratio).
 * - Upward kicks are softened, so piles spread sideways and down rather than fly up.
 */
export function blastKick(
  source: BlastSource,
  target: BlastTarget,
  config: BlastConfig = MERGE_BLAST,
): Vector | null {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const distance = Math.hypot(dx, dy);
  const gap = Math.max(0, distance - source.radius - target.radius);
  const reach = blastReach(source.radius, config);
  if (gap >= reach) {
    return null;
  }

  const falloff = 1 - gap / reach;
  const sizeRatio = Math.min(1, source.radius / target.radius);
  const speed = Math.min(
    config.maxSpeed,
    (config.baseSpeed + source.level * config.speedPerLevel) * falloff * sizeRatio,
  );
  // Two fruits at the same point: push straight up (rare, but avoids dividing by zero).
  const [nx, ny] = distance > 1e-6 ? [dx / distance, dy / distance] : [0, -1];
  const vy = ny * speed;
  return { x: nx * speed, y: vy < 0 ? vy * config.upwardFactor : vy };
}
