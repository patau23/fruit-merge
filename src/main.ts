import Phaser from 'phaser';

import { gameConfig } from '@/game/config/game.config';

import '@/styles/global.css';

export const game = new Phaser.Game(gameConfig);
