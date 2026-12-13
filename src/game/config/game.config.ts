import Phaser from 'phaser';

import { BootScene } from '@/game/scenes/BootScene';
import { GameScene } from '@/game/scenes/GameScene';

/** Base (design) resolution. The canvas is scaled to fit the screen keeping this aspect ratio. */
export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 800;

export const BACKGROUND_COLOR = '#2b2b45';

/** Gravity applied to every Matter body (1 = Matter.js default). */
export const GRAVITY_Y = 1;

/**
 * Draws Matter.js bodies, constraints and velocities on top of the game.
 * Flip to `true` while working on physics.
 */
export const PHYSICS_DEBUG = false;

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: BACKGROUND_COLOR,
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
      debug: PHYSICS_DEBUG,
    },
  },
  scene: [BootScene, GameScene],
};
