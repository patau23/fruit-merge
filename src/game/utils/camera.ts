import type Phaser from 'phaser';

import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from '@/game/constants/display';

/** Zooms the main camera so the scene works in 480×800 units on a RENDER_SCALE-sized canvas. */
export function setupCamera(scene: Phaser.Scene): Phaser.Cameras.Scene2D.Camera {
  const camera = scene.cameras.main;
  camera.setZoom(RENDER_SCALE);
  camera.centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
  return camera;
}
