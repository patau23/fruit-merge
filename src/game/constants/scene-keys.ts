/** Unique keys used to register and switch between Phaser scenes. */
export const SceneKeys = {
  Boot: 'BootScene',
  Game: 'GameScene',
} as const;

export type SceneKey = (typeof SceneKeys)[keyof typeof SceneKeys];
