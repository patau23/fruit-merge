/** Returns a random index, where each index is chosen proportionally to its weight. */
export function pickWeightedIndex(
  weights: readonly number[],
  random: () => number = Math.random,
): number {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (total <= 0) {
    throw new RangeError('Weights must contain at least one positive value');
  }

  let roll = random() * total;
  let lastPositive = 0;
  for (const [index, weight] of weights.entries()) {
    if (weight > 0) {
      lastPositive = index;
    }
    roll -= weight;
    if (roll < 0) {
      return index;
    }
  }
  // Floating point rounding can leave `roll` at ~0: fall back to the last positive weight.
  return lastPositive;
}

/** Small deterministic PRNG (mulberry32), so procedural art looks the same on every run. */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
