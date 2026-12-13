export type FruitKind =
  | 'blueberry'
  | 'cherry'
  | 'lime'
  | 'plum'
  | 'kiwi'
  | 'orange'
  | 'apple'
  | 'peach'
  | 'coconut'
  | 'pomelo'
  | 'pumpkin';

/** Static description of one fruit level. */
export interface FruitDefinition {
  /** Index in the fruit table, 0 = smallest. */
  readonly level: number;
  readonly kind: FruitKind;
  /** Display name for the UI. */
  readonly name: string;
  /** Physical and visual radius in game units. */
  readonly radius: number;
  /** Main colour, used for particles and UI accents. */
  readonly color: number;
  /** Points awarded when this fruit is created by a merge. */
  readonly score: number;
}
