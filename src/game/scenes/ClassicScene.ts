import { RENDER_SCALE } from '@/game/constants/display';
import { GameEvents } from '@/game/constants/events';
import { DANGER_GRACE_MS, GAME_OVER_DELAY_MS, WALL_FRICTION } from '@/game/constants/gameplay';
import {
  CONTAINER,
  CONTAINER_WIDTH,
  DANGER_LINE_Y,
  WALL_THICKNESS,
  WALL_TOP,
} from '@/game/constants/layout';
import { SceneKeys } from '@/game/constants/scene-keys';
import { Colors } from '@/game/constants/theme';
import { PlayScene } from '@/game/scenes/PlayScene';
import { updateDanger } from '@/game/systems/danger';
import { ScoreSystem } from '@/game/systems/ScoreSystem';
import type { GameState, HudState } from '@/game/types/game';
import { TextureKeys } from '@/game/utils/textures';

/** Pause between losing and showing the game-over panel, so the player sees what happened. */
const GAME_OVER_PANEL_DELAY_MS = 700;

/**
 * Classic mode: a fixed container; the game ends when a fruit stays above the rim too long.
 */
export class ClassicScene extends PlayScene {
  private state: GameState = 'playing';
  private dangerLine!: Phaser.GameObjects.Graphics;
  private score!: ScoreSystem;

  constructor() {
    super(SceneKeys.Classic);
  }

  create(): void {
    this.state = 'playing';
    this.score = new ScoreSystem();

    this.add
      .image(0, 0, TextureKeys.Background)
      .setOrigin(0)
      .setScale(1 / RENDER_SCALE);
    this.createContainer();
    this.dangerLine = this.add.graphics().setDepth(5);

    this.setupPlay();
    this.launchHud();
  }

  override update(time: number, delta: number): void {
    if (this.state !== 'playing') {
      return;
    }
    this.updatePlay(delta);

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

  getHudState(): HudState {
    return {
      score: this.score.score,
      info: this.recordText(),
      nextLevel: this.drop.upcomingLevel,
    };
  }

  protected addScore(points: number): void {
    this.score.add(points);
    this.events.emit(GameEvents.ScoreChanged, this.score.score);
    this.events.emit(GameEvents.InfoChanged, this.recordText());
  }

  private recordText(): string {
    return `Рекорд: ${String(this.score.best)}`;
  }

  private createContainer(): void {
    const { left, right, top, bottom } = CONTAINER;
    const half = WALL_THICKNESS / 2;
    const wallHeight = bottom - WALL_TOP;
    const wallCenterY = WALL_TOP + wallHeight / 2;
    const options = { isStatic: true, label: 'wall', friction: WALL_FRICTION };

    this.matter.add.rectangle(left - half, wallCenterY, WALL_THICKNESS, wallHeight, options);
    this.matter.add.rectangle(right + half, wallCenterY, WALL_THICKNESS, wallHeight, options);
    this.matter.add.rectangle(
      (left + right) / 2,
      bottom + half,
      CONTAINER_WIDTH + WALL_THICKNESS * 2,
      WALL_THICKNESS,
      options,
    );

    this.drawContainer(this.add.graphics(), top - 6);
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
