/** Unique keys used to register and switch between Phaser scenes. */
export const SceneKeys = {
  Boot: 'BootScene',
  Menu: 'MenuScene',
  Classic: 'ClassicScene',
  Tower: 'TowerScene',
  UI: 'UIScene',
} as const;

export type SceneKey = (typeof SceneKeys)[keyof typeof SceneKeys];
