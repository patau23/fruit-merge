import Phaser from 'phaser';

import { REGISTRY_KEYS, STORAGE_KEYS } from '@/game/constants/gameplay';
import { SceneKeys } from '@/game/constants/scene-keys';
import { browserStorage } from '@/game/utils/storage';
import { generateTextures } from '@/game/utils/textures';

/**
 * First scene to run. All art is generated procedurally, so instead of loading files
 * it draws the textures, restores saved settings and hands off to the GameScene.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Boot);
  }

  preload(): void {
    // Files in `public/` are served from the site root, so paths start at `assets/`.
    // Queue image or audio files here if you add any, e.g.:
    // this.load.setPath('assets');
    // this.load.audio('music', 'sounds/music.mp3');
  }

  create(): void {
    generateTextures(this);
    const muted = browserStorage.get(STORAGE_KEYS.muted) === '1';
    this.registry.set(REGISTRY_KEYS.muted, muted);
    this.sound.mute = muted;
    this.scene.start(SceneKeys.Game);
  }
}
