import Phaser from 'phaser';

import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from '@/game/constants/display';
import { GameEvents } from '@/game/constants/events';
import { fruitTextureKey, getFruit } from '@/game/constants/fruits';
import { REGISTRY_KEYS, STORAGE_KEYS } from '@/game/constants/gameplay';
import { SceneKeys } from '@/game/constants/scene-keys';
import { Colors } from '@/game/constants/theme';
import { type HudLaunchData, PlayScene } from '@/game/scenes/PlayScene';
import { SoundSystem } from '@/game/systems/SoundSystem';
import type { GameOverResult } from '@/game/types/game';
import { setupCamera } from '@/game/utils/camera';
import { browserStorage } from '@/game/utils/storage';
import { createButton, createIconButton, textStyle } from '@/game/utils/ui';

const PREVIEW = { x: 372, y: 72, radius: 34, maxFruitRadius: 28 } as const;
const ICON_BUTTON_RADIUS = 20;
const MUTE_BUTTON = { x: 450, y: 34 } as const;
const MENU_BUTTON = { x: 450, y: 84 } as const;

/** Speaker icon, with sound waves when on and a cross when muted. */
function drawSpeaker(g: Phaser.GameObjects.Graphics, muted: boolean): void {
  g.fillStyle(0xffffff, 0.9);
  g.fillRect(-10, -4, 5, 8);
  g.fillTriangle(-6, -4, 2, -10, 2, 10);
  g.fillTriangle(-6, -4, 2, 10, -6, 4);
  g.lineStyle(2, 0xffffff, 0.9);
  if (muted) {
    g.lineBetween(5, -5, 12, 5);
    g.lineBetween(12, -5, 5, 5);
  } else {
    g.beginPath();
    g.arc(3, 0, 5, -0.9, 0.9);
    g.strokePath();
    g.beginPath();
    g.arc(3, 0, 9, -0.9, 0.9);
    g.strokePath();
  }
}

/** House icon for "back to menu". */
function drawHome(g: Phaser.GameObjects.Graphics): void {
  g.fillStyle(0xffffff, 0.9);
  g.fillTriangle(-10, -1, 0, -10, 10, -1);
  g.fillRect(-7, -1, 14, 10);
  g.fillStyle(Colors.panel, 1);
  g.fillRect(-2, 3, 4, 6);
}

/**
 * HUD drawn on top of a play scene: score, an info line (record or height), the next fruit,
 * sound and menu buttons, and the game-over panel. It only displays state.
 */
export class UIScene extends Phaser.Scene {
  private playScene!: PlayScene;
  private sounds!: SoundSystem;

  private scoreText!: Phaser.GameObjects.Text;
  private infoText!: Phaser.GameObjects.Text;
  private nextFruit!: Phaser.GameObjects.Image;
  private isLeaving = false;

  constructor() {
    super(SceneKeys.UI);
  }

  create(data: HudLaunchData): void {
    this.isLeaving = false;
    setupCamera(this);
    const playScene = this.scene.get(data.playSceneKey);
    if (!(playScene instanceof PlayScene)) {
      throw new Error(`UIScene requires a play scene, got "${data.playSceneKey}"`);
    }
    this.playScene = playScene;
    this.sounds = new SoundSystem(this.sound);

    this.createTopShade();
    this.createScore();
    this.createNextPreview();
    this.createButtons();

    const state = playScene.getHudState();
    this.setScore(state.score, false);
    this.setInfo(state.info);
    this.setNextFruit(state.nextLevel);

    // The play scene's emitter outlives this scene, so listeners must be removed on shutdown.
    const events = playScene.events;
    events.on(GameEvents.ScoreChanged, this.setScore);
    events.on(GameEvents.InfoChanged, this.setInfo);
    events.on(GameEvents.NextFruitChanged, this.setNextFruit);
    events.on(GameEvents.GameOver, this.showGameOver);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      events.off(GameEvents.ScoreChanged, this.setScore);
      events.off(GameEvents.InfoChanged, this.setInfo);
      events.off(GameEvents.NextFruitChanged, this.setNextFruit);
      events.off(GameEvents.GameOver, this.showGameOver);
    });

    this.input.keyboard?.on('keydown-ESC', () => {
      this.leave(() => {
        this.playScene.goToMenu();
      });
    });
  }

  private get isMuted(): boolean {
    return this.registry.get(REGISTRY_KEYS.muted) === true;
  }

  /** Soft shade behind the HUD, so it stays readable over the walls and fruits below it. */
  private createTopShade(): void {
    const color = Colors.hudShade;
    this.add
      .graphics()
      .fillGradientStyle(color, color, color, color, 0.85, 0.85, 0, 0)
      .fillRect(0, 0, GAME_WIDTH, 140);
  }

  private createScore(): void {
    this.add.text(24, 16, 'СЧЁТ', textStyle(14, Colors.textMuted, true));
    this.scoreText = this.add.text(22, 32, '0', textStyle(40, Colors.text, true));
    this.infoText = this.add.text(24, 84, '', textStyle(16, Colors.accent));
  }

  private createNextPreview(): void {
    this.add.text(PREVIEW.x, 16, 'ДАЛЕЕ', textStyle(14, Colors.textMuted, true)).setOrigin(0.5, 0);
    this.add
      .circle(PREVIEW.x, PREVIEW.y, PREVIEW.radius, 0xffffff, 0.08)
      .setStrokeStyle(2, Colors.containerBorder, 0.6);
    this.nextFruit = this.add.image(PREVIEW.x, PREVIEW.y, fruitTextureKey(0));
  }

  private createButtons(): void {
    const mute = createIconButton(
      this,
      MUTE_BUTTON.x,
      MUTE_BUTTON.y,
      ICON_BUTTON_RADIUS,
      (g) => {
        drawSpeaker(g, this.isMuted);
      },
      () => {
        const muted = !this.isMuted;
        this.registry.set(REGISTRY_KEYS.muted, muted);
        this.sound.mute = muted;
        browserStorage.set(STORAGE_KEYS.muted, muted ? '1' : '0');
        mute.redraw();
        if (!muted) {
          this.sounds.playClick();
        }
      },
    );

    createIconButton(this, MENU_BUTTON.x, MENU_BUTTON.y, ICON_BUTTON_RADIUS, drawHome, () => {
      this.leave(() => {
        this.playScene.goToMenu();
      });
    });
  }

  private readonly setScore = (score: number, animate = true): void => {
    this.scoreText.setText(String(score));
    if (animate) {
      this.tweens.add({
        targets: this.scoreText,
        scale: { from: 1.18, to: 1 },
        duration: 180,
        ease: Phaser.Math.Easing.Quadratic.Out,
      });
    }
  };

  private readonly setInfo = (info: string): void => {
    this.infoText.setText(info);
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

    const width = 360;
    const height = 390;
    const background = this.add.graphics();
    background.fillStyle(Colors.panel, 0.98);
    background.fillRoundedRect(-width / 2, -height / 2, width, height, 24);
    background.lineStyle(3, Colors.panelBorder, 1);
    background.strokeRoundedRect(-width / 2, -height / 2, width, height, 24);

    const title = this.add.text(0, -150, 'Игра окончена', textStyle(30, Colors.text, true));
    const scoreLabel = this.add.text(0, -98, 'Ваш счёт', textStyle(16, Colors.textMuted));
    const scoreValue = this.add.text(
      0,
      -58,
      String(result.score),
      textStyle(54, Colors.accent, true),
    );
    const record = result.isNewRecord
      ? this.add.text(0, -2, 'Новый рекорд!', textStyle(20, Colors.accent, true))
      : this.add.text(0, -2, `Рекорд: ${String(result.best)}`, textStyle(18, Colors.textMuted));
    for (const text of [title, scoreLabel, scoreValue, record]) {
      text.setOrigin(0.5);
    }

    const restart = (): void => {
      this.leave(() => {
        this.playScene.restartGame();
      });
    };
    const toMenu = (): void => {
      this.leave(() => {
        this.playScene.goToMenu();
      });
    };
    const playAgain = createButton(this, 0, 74, {
      width: 240,
      height: 62,
      label: 'Играть снова',
      onClick: restart,
    });
    const menu = createButton(this, 0, 144, {
      width: 240,
      height: 50,
      label: 'В меню',
      fontSize: 19,
      variant: 'secondary',
      onClick: toMenu,
    });

    const panel = this.add.container(cx, cy, [
      background,
      title,
      scoreLabel,
      scoreValue,
      record,
      playAgain,
      menu,
    ]);
    panel.setScale(0.85).setAlpha(0);
    this.tweens.add({
      targets: panel,
      scale: 1,
      alpha: 1,
      duration: 320,
      ease: Phaser.Math.Easing.Back.Out,
    });

    this.input.keyboard?.once('keydown-ENTER', restart);
    this.input.keyboard?.once('keydown-SPACE', restart);
  };

  /** Runs a scene change once: Enter, Space, Esc and a click can all fire before it happens. */
  private leave(action: () => void): void {
    if (this.isLeaving) {
      return;
    }
    this.isLeaving = true;
    this.sounds.playClick();
    action();
  }
}
