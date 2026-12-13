import Phaser from 'phaser';

import { SceneKeys } from '@/game/constants/scene-keys';

/**
 * Main gameplay scene. Currently an empty playfield with Matter.js physics running.
 */
export class GameScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Game);
  }

  create(): void {
    const { width, height } = this.scale.gameSize;
    const { x, y } = this.matter.world.localWorld.gravity;

    console.info(
      `[GameScene] ready: ${String(width)}x${String(height)}, gravity (${String(x)}, ${String(y)})`,
    );
  }

  override update(_time: number, _delta: number): void {
    // Per-frame game logic goes here.
  }
}
