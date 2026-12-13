import Phaser from 'phaser';

import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from '@/game/constants/display';
import { GameEvents } from '@/game/constants/events';
import { fruitTextureKey, getFruit } from '@/game/constants/fruits';
import { REGISTRY_KEYS, STORAGE_KEYS } from '@/game/constants/gameplay';
import { SceneKeys } from '@/game/constants/scene-keys';
import { Colors, FONT_FAMILY } from '@/game/constants/theme';
import { GameScene } from '@/game/scenes/GameScene';
import { SoundSystem } from '@/game/systems/SoundSystem';
import type { GameOverResult } from '@/game/types/game';
import { setupCamera } from '@/game/utils/camera';
import { browserStorage } from '@/game/utils/storage';

const PREVIEW = { x: 372, y: 72, radius: 34, maxFruitRadius: 28 } as const;
const MUTE_BUTTON = { x: 450, y: 34, radius: 20 } as const;

function textStyle(
  fontSize: number,
  color: string,
  bold = false,
): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: FONT_FAMILY,
    fontSize: `${String(fontSize)}px`,
    fontStyle: bold ? 'bold' : 'normal',
    color,
    resolution: RENDER_SCALE,
  };
}

/**
 * HUD drawn on top of the GameScene: score, record, next fruit, sound toggle
 * and the game-over panel. It only displays state; the GameScene owns it.
 */
export class UIScene extends Phaser.Scene {
  private gameScene!: GameScene;
  private sounds!: SoundSystem;

  private scoreText!: Phaser.GameObjects.Text;
  private bestText!: Phaser.GameObjects.Text;
  private nextFruit!: Phaser.GameObjects.Image;
  private muteIcon!: Phaser.GameObjects.Graphics;
  private isRestarting = false;

  constructor() {
    super(SceneKeys.UI);
  }

  create(): void {
    this.isRestarting = false;
    setupCamera(this);
    const gameScene = this.scene.get(SceneKeys.Game);
    if (!(gameScene instanceof GameScene)) {
      throw new Error('UIScene requires a running GameScene');
    }
    this.gameScene = gameScene;
    this.sounds = new SoundSystem(this.sound);

    this.createScore();
    this.createNextPreview();
    this.createMuteButton();

    const state = this.gameScene.getHudState();
    this.setScore(state.score, state.best, false);
    this.setNextFruit(state.nextLevel);

    // The GameScene's emitter outlives this scene, so listeners must be removed on shutdown.
    const gameEvents = this.gameScene.events;
    gameEvents.on(GameEvents.ScoreChanged, this.setScore);
    gameEvents.on(GameEvents.NextFruitChanged, this.setNextFruit);
    gameEvents.on(GameEvents.GameOver, this.showGameOver);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      gameEvents.off(GameEvents.ScoreChanged, this.setScore);
      gameEvents.off(GameEvents.NextFruitChanged, this.setNextFruit);
      gameEvents.off(GameEvents.GameOver, this.showGameOver);
    });
  }

  private createScore(): void {
    this.add.text(24, 16, 'СЧЁТ', textStyle(14, Colors.textMuted, true));
    this.scoreText = this.add.text(22, 32, '0', textStyle(40, Colors.text, true));
    this.bestText = this.add.text(24, 84, '', textStyle(16, Colors.accent));
  }

  private createNextPreview(): void {
    this.add.text(PREVIEW.x, 16, 'ДАЛЕЕ', textStyle(14, Colors.textMuted, true)).setOrigin(0.5, 0);
    this.add
      .circle(PREVIEW.x, PREVIEW.y, PREVIEW.radius, 0xffffff, 0.08)
      .setStrokeStyle(2, Colors.containerBorder, 0.6);
    this.nextFruit = this.add.image(PREVIEW.x, PREVIEW.y, fruitTextureKey(0));
  }

  private createMuteButton(): void {
    const { x, y, radius } = MUTE_BUTTON;
    this.add.circle(x, y, radius, 0xffffff, 0.08).setStrokeStyle(2, Colors.containerBorder, 0.6);
    this.muteIcon = this.add.graphics();
    this.drawMuteIcon();

    const hitArea = this.add.zone(x, y, radius * 2.4, radius * 2.4);
    hitArea.setInteractive({ useHandCursor: true });
    hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
      const muted = !this.isMuted;
      this.registry.set(REGISTRY_KEYS.muted, muted);
      this.sound.mute = muted;
      browserStorage.set(STORAGE_KEYS.muted, muted ? '1' : '0');
      this.drawMuteIcon();
      if (!muted) {
        this.sounds.playClick();
      }
    });
  }

  private get isMuted(): boolean {
    return this.registry.get(REGISTRY_KEYS.muted) === true;
  }

  /** Speaker icon, with sound waves when on and a cross when muted. */
  private drawMuteIcon(): void {
    const { x, y } = MUTE_BUTTON;
    const g = this.muteIcon;
    g.clear();
    g.fillStyle(0xffffff, 0.9);
    g.fillRect(x - 10, y - 4, 5, 8);
    g.fillTriangle(x - 6, y - 4, x + 2, y - 10, x + 2, y + 10);
    g.fillTriangle(x - 6, y - 4, x + 2, y + 10, x - 6, y + 4);

    g.lineStyle(2, 0xffffff, 0.9);
    if (this.isMuted) {
      g.lineBetween(x + 5, y - 5, x + 12, y + 5);
      g.lineBetween(x + 12, y - 5, x + 5, y + 5);
    } else {
      g.beginPath();
      g.arc(x + 3, y, 5, -0.9, 0.9);
      g.strokePath();
      g.beginPath();
      g.arc(x + 3, y, 9, -0.9, 0.9);
      g.strokePath();
    }
  }

  private readonly setScore = (score: number, best: number, animate = true): void => {
    this.scoreText.setText(String(score));
    this.bestText.setText(`Рекорд: ${String(best)}`);
    if (animate) {
      this.tweens.add({
        targets: this.scoreText,
        scale: { from: 1.18, to: 1 },
        duration: 180,
        ease: Phaser.Math.Easing.Quadratic.Out,
      });
    }
  };

  private readonly setNextFruit = (level: number): void => {
    const { radius } = getFruit(level);
    const displayRadius = Math.min(PREVIEW.maxFruitRadius, radius);
    this.nextFruit.setTexture(fruitTextureKey(level));
    this.nextFruit.setScale(displayRadius / (radius * RENDER_SCALE));
  };

  private readonly showGameOver = (result: GameOverResult): void => {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    // Full-screen overlay; being interactive, it also blocks clicks on anything below.
    const overlay = this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.6);
    overlay.setInteractive();
    overlay.setAlpha(0);
    this.tweens.add({ targets: overlay, alpha: 1, duration: 250 });

    const panel = this.add.container(cx, cy);
    const width = 360;
    const height = 330;
    const background = this.add.graphics();
    background.fillStyle(Colors.panel, 0.98);
    background.fillRoundedRect(-width / 2, -height / 2, width, height, 24);
    background.lineStyle(3, Colors.panelBorder, 1);
    background.strokeRoundedRect(-width / 2, -height / 2, width, height, 24);

    const title = this.add.text(0, -120, 'Игра окончена', textStyle(30, Colors.text, true));
    const scoreLabel = this.add.text(0, -66, 'Ваш счёт', textStyle(16, Colors.textMuted));
    const scoreValue = this.add.text(
      0,
      -26,
      String(result.score),
      textStyle(54, Colors.accent, true),
    );
    const record = result.isNewRecord
      ? this.add.text(0, 30, 'Новый рекорд!', textStyle(20, Colors.accent, true))
      : this.add.text(0, 30, `Рекорд: ${String(result.best)}`, textStyle(18, Colors.textMuted));

    for (const text of [title, scoreLabel, scoreValue, record]) {
      text.setOrigin(0.5);
    }

    const button = this.createButton(0, 105, 240, 64, 'Играть снова', () => {
      this.restart();
    });
    panel.add([background, title, scoreLabel, scoreValue, record, ...button]);

    panel.setScale(0.85).setAlpha(0);
    this.tweens.add({
      targets: panel,
      scale: 1,
      alpha: 1,
      duration: 320,
      ease: Phaser.Math.Easing.Back.Out,
    });

    const keyboard = this.input.keyboard;
    keyboard?.once('keydown-ENTER', () => {
      this.restart();
    });
    keyboard?.once('keydown-SPACE', () => {
      this.restart();
    });
  };

  private createButton(
    x: number,
    y: number,
    width: number,
    height: number,
    label: string,
    onClick: () => void,
  ): Phaser.GameObjects.GameObject[] {
    const background = this.add.graphics();
    const draw = (color: number): void => {
      background.clear();
      background.fillStyle(color, 1);
      background.fillRoundedRect(x - width / 2, y - height / 2, width, height, height / 2);
    };
    draw(Colors.button);

    const text = this.add.text(x, y, label, textStyle(22, Colors.buttonText, true)).setOrigin(0.5);
    const hitArea = this.add.zone(x, y, width, height).setInteractive({ useHandCursor: true });
    hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => {
      draw(Colors.buttonHover);
    });
    hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => {
      draw(Colors.button);
    });
    hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, onClick);

    return [background, text, hitArea];
  }

  private restart(): void {
    // Enter, Space and a click can all fire before the scene actually restarts.
    if (this.isRestarting) {
      return;
    }
    this.isRestarting = true;
    this.sounds.playClick();
    this.gameScene.restartGame();
  }
}
