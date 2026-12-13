import Phaser from 'phaser';

import { RENDER_SCALE } from '@/game/constants/display';
import { GameEvents } from '@/game/constants/events';
import {
  DANGER_GRACE_MS,
  GAME_OVER_DELAY_MS,
  MERGE_GROW_MS,
  MERGE_START_SCALE,
} from '@/game/constants/gameplay';
import {
  CONTAINER,
  CONTAINER_WIDTH,
  DANGER_LINE_Y,
  WALL_THICKNESS,
  WALL_TOP,
} from '@/game/constants/layout';
import { SceneKeys } from '@/game/constants/scene-keys';
import { Colors } from '@/game/constants/theme';
import { Fruit, FRUIT_BASE_SCALE } from '@/game/entities/Fruit';
import { updateDanger } from '@/game/systems/danger';
import { DropSystem } from '@/game/systems/DropSystem';
import { EffectsSystem } from '@/game/systems/EffectsSystem';
import { resolveMerge } from '@/game/systems/merge-rules';
import { MergeSystem } from '@/game/systems/MergeSystem';
import { ScoreSystem } from '@/game/systems/ScoreSystem';
import { SoundSystem } from '@/game/systems/SoundSystem';
import type { GameState, HudState } from '@/game/types/game';
import { setupCamera } from '@/game/utils/camera';
import { TextureKeys } from '@/game/utils/textures';

/** Pause between losing and showing the game-over panel, so the player sees what happened. */
const GAME_OVER_PANEL_DELAY_MS = 700;

/**
 * Main gameplay scene: owns the container, the fruits and the game state,
 * and wires the systems together. The HUD lives in the parallel UIScene.
 */
export class GameScene extends Phaser.Scene {
  // Scene instances are reused on restart, so all state is (re)initialised in create().
  private state: GameState = 'playing';
  private fruits = new Set<Fruit>();
  private dangerLine!: Phaser.GameObjects.Graphics;

  private score!: ScoreSystem;
  private drop!: DropSystem;
  private merges!: MergeSystem;
  private sounds!: SoundSystem;
  private effects!: EffectsSystem;

  constructor() {
    super(SceneKeys.Game);
  }

  create(): void {
    this.state = 'playing';
    this.fruits = new Set();

    setupCamera(this);
    this.add
      .image(0, 0, TextureKeys.Background)
      .setOrigin(0)
      .setScale(1 / RENDER_SCALE);
    this.createContainer();
    this.dangerLine = this.add.graphics().setDepth(5);

    this.score = new ScoreSystem();
    this.sounds = new SoundSystem(this.sound);
    this.effects = new EffectsSystem(this);
    this.merges = new MergeSystem(this, (a, b) => {
      this.mergeFruits(a, b);
    });
    this.drop = new DropSystem(this, {
      onDrop: (level, x, y) => {
        this.spawnFruit(level, x, y);
        this.sounds.playDrop();
      },
      onNextChanged: (level) => {
        this.events.emit(GameEvents.NextFruitChanged, level);
      },
    });

    // (Re)start the HUD on top of this scene. If it is already running it is restarted.
    this.scene.launch(SceneKeys.UI);
  }

  override update(time: number, delta: number): void {
    if (this.state !== 'playing') {
      return;
    }
    this.drop.update(delta);
    this.merges.flush();

    const danger = updateDanger(this.fruits, time, delta, {
      lineY: DANGER_LINE_Y,
      graceMs: DANGER_GRACE_MS,
      limitMs: GAME_OVER_DELAY_MS,
    });
    this.drawDangerLine(danger, time);
    if (danger >= 1) {
      this.endGame();
    }
  }

  /** Snapshot for the HUD when it (re)starts. */
  getHudState(): HudState {
    return {
      score: this.score.score,
      best: this.score.best,
      nextLevel: this.drop.upcomingLevel,
    };
  }

  restartGame(): void {
    this.scene.restart();
  }

  private createContainer(): void {
    const { left, right, top, bottom } = CONTAINER;
    const half = WALL_THICKNESS / 2;
    const wallHeight = bottom - WALL_TOP;
    const wallCenterY = WALL_TOP + wallHeight / 2;
    const options = { isStatic: true, label: 'wall', friction: 0.3 };

    this.matter.add.rectangle(left - half, wallCenterY, WALL_THICKNESS, wallHeight, options);
    this.matter.add.rectangle(right + half, wallCenterY, WALL_THICKNESS, wallHeight, options);
    this.matter.add.rectangle(
      (left + right) / 2,
      bottom + half,
      CONTAINER_WIDTH + WALL_THICKNESS * 2,
      WALL_THICKNESS,
      options,
    );

    const graphics = this.add.graphics();
    graphics.fillStyle(Colors.containerFill, 0.06);
    graphics.fillRoundedRect(left, top, CONTAINER_WIDTH, bottom - top, {
      tl: 0,
      tr: 0,
      bl: 18,
      br: 18,
    });
    graphics.lineStyle(6, Colors.containerBorder, 0.9);
    graphics.beginPath();
    graphics.moveTo(left - 3, top - 6);
    graphics.lineTo(left - 3, bottom - 15);
    graphics.arc(left + 15, bottom - 15, 18, Math.PI, Math.PI / 2, true);
    graphics.lineTo(right - 15, bottom + 3);
    graphics.arc(right - 15, bottom - 15, 18, Math.PI / 2, 0, true);
    graphics.lineTo(right + 3, top - 6);
    graphics.strokePath();
  }

  private spawnFruit(level: number, x: number, y: number): Fruit {
    const fruit = new Fruit(this, x, y, level);
    this.fruits.add(fruit);
    return fruit;
  }

  private removeFruit(fruit: Fruit): void {
    this.fruits.delete(fruit);
    fruit.destroy();
  }

  private mergeFruits(a: Fruit, b: Fruit): void {
    const x = (a.x + b.x) / 2;
    const y = (a.y + b.y) / 2;
    const { level, definition } = a;
    this.removeFruit(a);
    this.removeFruit(b);

    const outcome = resolveMerge(level);
    this.score.add(outcome.points);
    this.events.emit(GameEvents.ScoreChanged, this.score.score, this.score.best);

    if (outcome.kind === 'vanish') {
      this.effects.vanish(x, y, definition.radius, definition.color, outcome.points);
      this.sounds.playMaxMerge();
      return;
    }

    const merged = this.spawnFruit(outcome.level, x, y);
    const { radius, color } = merged.definition;
    // Keep the new, bigger fruit inside the container.
    merged.setPosition(
      Phaser.Math.Clamp(x, CONTAINER.left + radius, CONTAINER.right - radius),
      Math.min(y, CONTAINER.bottom - radius),
    );
    // Grow it from a smaller size, so it pushes neighbours aside smoothly
    // instead of appearing on top of them and launching them into the air.
    merged.setScale(FRUIT_BASE_SCALE * MERGE_START_SCALE);
    this.tweens.add({
      targets: merged,
      scale: FRUIT_BASE_SCALE,
      duration: MERGE_GROW_MS,
      ease: Phaser.Math.Easing.Back.Out,
    });

    this.effects.merge(merged.x, merged.y, radius, color, outcome.level, outcome.points);
    this.sounds.playMerge(outcome.level);
  }

  private drawDangerLine(danger: number, time: number): void {
    const g = this.dangerLine;
    g.clear();
    if (danger <= 0) {
      return;
    }
    // Pulse faster as the game gets closer to being lost.
    const pulse = 0.5 + 0.5 * Math.sin(time / (140 - danger * 90));
    g.lineStyle(3, Colors.danger, 0.35 + 0.65 * pulse * danger);
    for (let x = CONTAINER.left; x < CONTAINER.right; x += 18) {
      g.lineBetween(x, DANGER_LINE_Y, Math.min(x + 10, CONTAINER.right), DANGER_LINE_Y);
    }
  }

  private endGame(): void {
    this.state = 'gameOver';
    this.drop.setEnabled(false);
    this.matter.world.pause();
    this.drawDangerLine(1, this.time.now);

    const result = this.score.finish();
    this.sounds.playGameOver();
    this.effects.gameOver();
    for (const fruit of this.fruits) {
      if (fruit.timeAboveLine > 0) {
        this.tweens.add({ targets: fruit, alpha: 0.35, duration: 200, yoyo: true, repeat: 3 });
      }
    }

    this.time.delayedCall(GAME_OVER_PANEL_DELAY_MS, () => {
      this.events.emit(GameEvents.GameOver, result);
    });
  }
}
