import Phaser from 'phaser';

import { SceneKeys } from '@/game/constants/scene-keys';

/**
 * First scene to run. Loads assets (from `public/assets`) and hands off to the GameScene.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Boot);
  }

  preload(): void {
    // Files in `public/` are served from the site root, so paths start at `assets/`.
    this.load.setPath('assets');

    // Queue assets here, e.g.:
    // this.load.image('cherry', 'fruits/cherry.png');
    // this.load.audio('merge', 'sounds/merge.mp3');
  }

  create(): void {
    this.scene.start(SceneKeys.Game);
  }
}
