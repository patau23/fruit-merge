import Phaser from 'phaser';

import { RENDER_SCALE } from '@/game/constants/display';
import { BIG_MERGE_LEVEL } from '@/game/constants/gameplay';
import { FONT_FAMILY } from '@/game/constants/theme';
import { TextureKeys } from '@/game/utils/textures';

/** Visual and haptic feedback: particles, score popups, camera shake, vibration. */
export class EffectsSystem {
  constructor(private readonly scene: Phaser.Scene) {}

  merge(x: number, y: number, radius: number, color: number, level: number, points: number): void {
    // A small "pop": a few short-lived sparks and a thin ring just past the fruit's edge.
    this.pop(x, y, radius, color, level);
    this.ring(x, y, radius, color, 1.2, 2, 220);
    this.scorePopup(x, y - radius * 0.3, points);

    if (level >= BIG_MERGE_LEVEL) {
      this.scene.cameras.main.shake(120, 0.003);
      this.vibrate(35);
    } else {
      this.vibrate(10);
    }
  }

  vanish(x: number, y: number, radius: number, color: number, points: number): void {
    this.burst(x, y, radius * 1.5, color, 60);
    this.ring(x, y, radius * 1.4, 0xffffff, 1.5, 4, 320);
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

  /** Merge sparks: few, slow and short-lived; slightly more for bigger fruits. */
  private pop(x: number, y: number, radius: number, color: number, level: number): void {
    const emitter = this.scene.add.particles(x, y, TextureKeys.Particle, {
      emitting: false,
      speed: { min: 40 + radius * 0.6, max: 70 + radius * 1.2 },
      angle: { min: 0, max: 360 },
      lifespan: { min: 160, max: 280 },
      scale: { start: 0.5 / RENDER_SCALE, end: 0 },
      alpha: { start: 0.9, end: 0 },
      tint: [color, 0xffffff],
    });
    emitter.setDepth(10);
    // Emit from the fruit's edge, not its centre, so the sparks are not hidden behind it.
    emitter.addEmitZone({
      type: 'edge',
      source: new Phaser.Geom.Circle(0, 0, radius * 0.9),
      quantity: 6 + level,
    });
    emitter.explode(6 + level);
    this.scene.time.delayedCall(400, () => {
      emitter.destroy();
    });
  }

  private ring(
    x: number,
    y: number,
    radius: number,
    color: number,
    toScale: number,
    width: number,
    duration: number,
  ): void {
    const ring = this.scene.add.circle(x, y, radius).setStrokeStyle(width, color, 0.8).setDepth(9);
    this.scene.tweens.add({
      targets: ring,
      scale: toScale,
      alpha: 0,
      duration,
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
