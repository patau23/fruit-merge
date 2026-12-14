import type Phaser from 'phaser';

import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from '@/game/constants/display';
import { FRUITS, fruitTextureKey } from '@/game/constants/fruits';
import { Colors } from '@/game/constants/theme';
import { drawFruit, FRUIT_ART_PADDING } from '@/game/utils/fruit-art';
import { createSeededRandom } from '@/game/utils/random';

export const TextureKeys = {
  Particle: 'particle',
  Background: 'background',
  Stars: 'stars',
} as const;

/**
 * All textures are generated at RENDER_SCALE resolution, so game objects using them
 * must be displayed at 1 / RENDER_SCALE scale.
 */
function createCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): void {
  if (scene.textures.exists(key)) {
    return;
  }
  const texture = scene.textures.createCanvas(key, Math.ceil(width), Math.ceil(height));
  if (!texture) {
    throw new Error(`Could not create texture "${key}"`);
  }
  draw(texture.getContext());
  texture.refresh();
}

/** Size in texture pixels of the square texture for a fruit of the given radius. */
export function fruitTextureSize(radius: number): number {
  return Math.ceil(radius * (1 + FRUIT_ART_PADDING) * 2 * RENDER_SCALE);
}

function generateFruitTextures(scene: Phaser.Scene): void {
  for (const fruit of FRUITS) {
    const size = fruitTextureSize(fruit.radius);
    createCanvasTexture(scene, fruitTextureKey(fruit.level), size, size, (ctx) => {
      drawFruit(ctx, fruit, size / 2, size / 2, fruit.radius * RENDER_SCALE);
    });
  }
}

function generateParticleTexture(scene: Phaser.Scene): void {
  const size = 16 * RENDER_SCALE;
  createCanvasTexture(scene, TextureKeys.Particle, size, size, (ctx) => {
    const c = size / 2;
    const gradient = ctx.createRadialGradient(c, c, 0, c, c, c);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.8)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  });
}

function generateBackgroundTexture(scene: Phaser.Scene): void {
  const width = GAME_WIDTH * RENDER_SCALE;
  const height = GAME_HEIGHT * RENDER_SCALE;
  createCanvasTexture(scene, TextureKeys.Background, width, height, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, Colors.backgroundTop);
    gradient.addColorStop(1, Colors.backgroundBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Soft out-of-focus circles for depth.
    const random = createSeededRandom(42);
    for (let i = 0; i < 14; i++) {
      const x = random() * width;
      const y = random() * height;
      const radius = (30 + random() * 90) * RENDER_SCALE;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
  });
}

/** Tileable star field for the tower background. */
function generateStarsTexture(scene: Phaser.Scene): void {
  const width = GAME_WIDTH * RENDER_SCALE;
  const height = GAME_HEIGHT * RENDER_SCALE;
  createCanvasTexture(scene, TextureKeys.Stars, width, height, (ctx) => {
    const random = createSeededRandom(7);
    for (let i = 0; i < 140; i++) {
      const x = random() * width;
      const y = random() * height;
      const radius = (0.4 + random() * random() * 1.6) * RENDER_SCALE;
      ctx.fillStyle = `rgba(255, 255, 255, ${String(0.35 + random() * 0.65)})`;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function generateTextures(scene: Phaser.Scene): void {
  generateFruitTextures(scene);
  generateParticleTexture(scene);
  generateBackgroundTexture(scene);
  generateStarsTexture(scene);
}
