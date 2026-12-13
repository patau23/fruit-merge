import type { FruitDefinition } from '@/game/types/fruit';

/** All fruit levels, from the smallest (0) to the largest. */
export const FRUITS: readonly FruitDefinition[] = [
  { level: 0, kind: 'blueberry', name: 'Черника', radius: 14, color: 0x4a5fc1, score: 1 },
  { level: 1, kind: 'cherry', name: 'Вишня', radius: 19, color: 0xd7263d, score: 3 },
  { level: 2, kind: 'lime', name: 'Лайм', radius: 25, color: 0x7cc242, score: 6 },
  { level: 3, kind: 'plum', name: 'Слива', radius: 31, color: 0x7b3fa0, score: 10 },
  { level: 4, kind: 'kiwi', name: 'Киви', radius: 38, color: 0x8fc63f, score: 15 },
  { level: 5, kind: 'orange', name: 'Апельсин', radius: 46, color: 0xf7941d, score: 21 },
  { level: 6, kind: 'apple', name: 'Яблоко', radius: 55, color: 0xe53935, score: 28 },
  { level: 7, kind: 'peach', name: 'Персик', radius: 65, color: 0xffab7a, score: 36 },
  { level: 8, kind: 'coconut', name: 'Кокос', radius: 76, color: 0x8a5a33, score: 45 },
  { level: 9, kind: 'pomelo', name: 'Помело', radius: 89, color: 0xe9e46b, score: 55 },
  { level: 10, kind: 'pumpkin', name: 'Тыква', radius: 104, color: 0xf57c1f, score: 66 },
];

export const MAX_FRUIT_LEVEL = FRUITS.length - 1;

/**
 * Relative chances of each level appearing as the next fruit to drop.
 * Only the first few (small) levels can spawn; larger ones are reached by merging.
 */
export const SPAWN_WEIGHTS: readonly number[] = [30, 26, 20, 14, 10];

export function getFruit(level: number): FruitDefinition {
  const fruit = FRUITS[level];
  if (!fruit) {
    throw new RangeError(`Unknown fruit level: ${String(level)}`);
  }
  return fruit;
}

export function fruitTextureKey(level: number): string {
  return `fruit-${String(level)}`;
}
