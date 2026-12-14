import Phaser from 'phaser';

import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from '@/game/constants/display';
import { Colors } from '@/game/constants/theme';
import { BootScene } from '@/game/scenes/BootScene';
import { ClassicScene } from '@/game/scenes/ClassicScene';
import { MenuScene } from '@/game/scenes/MenuScene';
import { TowerScene } from '@/game/scenes/TowerScene';
import { UIScene } from '@/game/scenes/UIScene';

/** Gravity applied to every Matter body (1 = Matter.js default). */
export const GRAVITY_Y = 1.3;

/**
 * Draws Matter.js bodies, constraints and velocities on top of the game.
 * Flip to `true` while working on physics.
 */
export const PHYSICS_DEBUG = false;

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  // The canvas is RENDER_SCALE times larger than the game; cameras zoom to compensate.
  width: GAME_WIDTH * RENDER_SCALE,
  height: GAME_HEIGHT * RENDER_SCALE,
  backgroundColor: Colors.pageBackground,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: {
    activePointers: 1,
  },
  render: {
    antialias: true,
    pixelArt: false,
  },
  physics: {
    default: 'matter',
    matter: {
      gravity: { x: 0, y: GRAVITY_Y },
      // More solver iterations keep tall stacks of heavy fruits from sinking into each other.
      positionIterations: 10,
      velocityIterations: 8,
      debug: PHYSICS_DEBUG,
    },
  },
  scene: [BootScene, MenuScene, ClassicScene, TowerScene, UIScene],
};
