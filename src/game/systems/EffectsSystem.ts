import Phaser from 'phaser';

import { RENDER_SCALE } from '@/game/constants/display';
import { BIG_MERGE_LEVEL } from '@/game/constants/gameplay';
import { FONT_FAMILY } from '@/game/constants/theme';
import { TextureKeys } from '@/game/utils/textures';

/** Visual and haptic feedback: particles, score popups, camera shake, vibration. */
export class EffectsSystem {
  constructor(private readonly scene: Phaser.Scene) {}

  merge(x: number, y: number, radius: number, color: number, level: number, points: number): void {
    this.burst(x, y, radius, color);
    this.ring(x, y, radius, color);
    this.scorePopup(x, y - radius * 0.3, points);

    if (level >= BIG_MERGE_LEVEL) {
      this.scene.cameras.main.shake(180, 0.006);
      this.vibrate(35);
    } else {
      this.vibrate(10);
    }
  }

  vanish(x: number, y: number, radius: number, color: number, points: number): void {
    this.burst(x, y, radius * 1.5, color, 60);
    this.ring(x, y, radius * 1.4, 0xffffff);
    this.scorePopup(x, y, points, 40);
    this.scene.cameras.main.flash(250, 255, 255, 255);
    this.scene.cameras.main.shake(300, 0.01);
    this.vibrate([40, 60, 40]);
  }

  gameOver(): void {
    this.scene.cameras.main.shake(400, 0.008);
    this.vibrate(200);
  }

  private burst(x: number, y: number, radius: number, color: number, count = 18): void {
    const emitter = this.scene.add.particles(x, y, TextureKeys.Particle, {
      emitting: false,
      speed: { min: radius * 1.5, max: radius * 4 },
      angle: { min: 0, max: 360 },
      lifespan: { min: 300, max: 550 },
      scale: { start: 0.9 / RENDER_SCALE, end: 0 },
      alpha: { start: 1, end: 0 },
      gravityY: 400,
      tint: [color, 0xffffff],
    });
    emitter.setDepth(10);
    emitter.explode(count);
    this.scene.time.delayedCall(700, () => {
      emitter.destroy();
    });
  }

  private ring(x: number, y: number, radius: number, color: number): void {
    const ring = this.scene.add.circle(x, y, radius).setStrokeStyle(4, color, 0.9).setDepth(9);
    this.scene.tweens.add({
      targets: ring,
      scale: 1.5,
      alpha: 0,
      duration: 320,
      ease: Phaser.Math.Easing.Cubic.Out,
      onComplete: () => {
        ring.destroy();
      },
    });
  }

  private scorePopup(x: number, y: number, points: number, fontSize = 24): void {
    const text = this.scene.add
      .text(x, y, `+${String(points)}`, {
        fontFamily: FONT_FAMILY,
        fontSize: `${String(fontSize)}px`,
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#2a1a4a',
        strokeThickness: 5,
        resolution: RENDER_SCALE,
      })
      .setOrigin(0.5)
      .setDepth(11);
    this.scene.tweens.add({
      targets: text,
      y: y - 50,
      alpha: 0,
      duration: 750,
      ease: Phaser.Math.Easing.Quadratic.Out,
      onComplete: () => {
        text.destroy();
      },
    });
  }

  private vibrate(pattern: number | number[]): void {
    if ('vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  }
}
