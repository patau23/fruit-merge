import { FRUITS } from '@/game/constants/fruits';
import { STORAGE_KEYS } from '@/game/constants/gameplay';
import type { KeyValueStorage } from '@/game/utils/storage';

const SAVE_VERSION = 1;
/** Fields per archived fruit in the flat `archive` array: level, x, y, angle. */
export const ARCHIVE_STRIDE = 4;

/** A fruit still present in the physics world (active or frozen). */
export interface FruitRecord {
  readonly level: number;
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly frozen: boolean;
}

export interface TowerSave {
  readonly score: number;
  /** Highest tower top reached, in game units above the container floor. */
  readonly maxHeight: number;
  readonly viewTop: number;
  readonly currentLevel: number;
  readonly nextLevel: number;
  readonly fruits: readonly FruitRecord[];
  /**
   * Fruits removed from the physics world, flattened as [level, x, y, angle, ...] to keep
   * the save compact. Never shown, but kept so the whole tower is preserved.
   */
  readonly archive: readonly number[];
}

const round = (value: number, digits: number): number => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

const isLevel = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) < FRUITS.length;

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

function parseFruit(value: unknown): FruitRecord | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const { level, x, y, angle, frozen } = value as Record<string, unknown>;
  if (!isLevel(level) || !isNumber(x) || !isNumber(y) || !isNumber(angle)) {
    return null;
  }
  return { level, x, y, angle, frozen: frozen === true };
}

export function serializeTower(save: TowerSave): string {
  return JSON.stringify({
    version: SAVE_VERSION,
    score: save.score,
    maxHeight: round(save.maxHeight, 1),
    viewTop: round(save.viewTop, 1),
    currentLevel: save.currentLevel,
    nextLevel: save.nextLevel,
    fruits: save.fruits.map((fruit) => ({
      level: fruit.level,
      x: round(fruit.x, 1),
      y: round(fruit.y, 1),
      angle: round(fruit.angle, 3),
      frozen: fruit.frozen,
    })),
    archive: save.archive,
  });
}

/** Parses a saved tower; returns null for missing, corrupted or incompatible data. */
export function parseTowerSave(json: string | null): TowerSave | null {
  if (json === null) {
    return null;
  }
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null) {
    return null;
  }
  const raw = data as Record<string, unknown>;
  const { version, score, maxHeight, viewTop, currentLevel, nextLevel, fruits, archive } = raw;
  if (
    version !== SAVE_VERSION ||
    !isNumber(score) ||
    !isNumber(maxHeight) ||
    !isNumber(viewTop) ||
    !isLevel(currentLevel) ||
    !isLevel(nextLevel) ||
    !Array.isArray(fruits) ||
    !Array.isArray(archive) ||
    archive.length % ARCHIVE_STRIDE !== 0 ||
    !archive.every(isNumber)
  ) {
    return null;
  }
  const parsedFruits = fruits.map(parseFruit);
  if (parsedFruits.some((fruit) => fruit === null)) {
    return null;
  }
  return {
    score,
    maxHeight,
    viewTop,
    currentLevel,
    nextLevel,
    fruits: parsedFruits as FruitRecord[],
    archive,
  };
}

export function archiveRecord(level: number, x: number, y: number, angle: number): number[] {
  return [level, round(x, 1), round(y, 1), round(angle, 3)];
}

export function totalFruitCount(save: TowerSave): number {
  return save.fruits.length + save.archive.length / ARCHIVE_STRIDE;
}

export function loadTower(storage: KeyValueStorage): TowerSave | null {
  return parseTowerSave(storage.get(STORAGE_KEYS.tower));
}

export function storeTower(storage: KeyValueStorage, save: TowerSave): void {
  storage.set(STORAGE_KEYS.tower, serializeTower(save));
}

export function clearTower(storage: KeyValueStorage): void {
  storage.remove(STORAGE_KEYS.tower);
}
