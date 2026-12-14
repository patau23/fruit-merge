import Phaser from 'phaser';

import { gameConfig } from '@/game/config/game.config';
import { silenceWhenHidden } from '@/game/utils/audio';

import '@/styles/global.css';

export const game = new Phaser.Game(gameConfig);
silenceWhenHidden(game);

declare global {
  interface Window {
    /** Dev builds only: the game instance, for inspecting state from the browser console. */
    game?: Phaser.Game;
  }
}

if (import.meta.env.DEV) {
  window.game = game;
}
