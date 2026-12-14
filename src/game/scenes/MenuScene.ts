import Phaser from 'phaser';

import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from '@/game/constants/display';
import { fruitTextureKey, getFruit } from '@/game/constants/fruits';
import { STORAGE_KEYS } from '@/game/constants/gameplay';
import { SceneKeys } from '@/game/constants/scene-keys';
import { Colors } from '@/game/constants/theme';
import { PX_PER_METER } from '@/game/constants/tower';
import { SoundSystem } from '@/game/systems/SoundSystem';
import { clearTower, loadTower, totalFruitCount } from '@/game/systems/tower/save';
import { setupCamera } from '@/game/utils/camera';
import { browserStorage } from '@/game/utils/storage';
import { TextureKeys } from '@/game/utils/textures';
import { createButton, textStyle } from '@/game/utils/ui';

const CENTER_X = GAME_WIDTH / 2;

/** Start screen: choose between the classic mode and the endless tower. */
export class MenuScene extends Phaser.Scene {
  private sounds!: SoundSystem;

  constructor() {
    super(SceneKeys.Menu);
  }

  create(): void {
    setupCamera(this);
    this.sounds = new SoundSystem(this.sound);
    this.add
      .image(0, 0, TextureKeys.Background)
      .setOrigin(0)
      .setScale(1 / RENDER_SCALE);

    this.createTitle();
    this.createModes();
  }

  private createTitle(): void {
    this.add.text(CENTER_X, 120, 'Fruit Merge', textStyle(52, Colors.text, true)).setOrigin(0.5);
    this.add
      .text(CENTER_X, 172, 'Сливай одинаковые фрукты', textStyle(18, Colors.textMuted))
      .setOrigin(0.5);

    // A small row of fruits that gently bob up and down.
    const levels = [0, 1, 2, 3, 4, 5, 6];
    const displayRadius = (level: number): number => 12 + level * 2.5;
    const gap = 8;
    const total = levels.reduce((sum, level) => sum + displayRadius(level) * 2 + gap, -gap);
    let x = CENTER_X - total / 2;
    for (const level of levels) {
      const radius = displayRadius(level);
      x += radius;
      const fruit = this.add
        .image(x, 250, fruitTextureKey(level))
        .setScale(radius / (getFruit(level).radius * RENDER_SCALE));
      this.tweens.add({
        targets: fruit,
        y: 242,
        duration: 900,
        delay: level * 120,
        yoyo: true,
        repeat: -1,
        ease: Phaser.Math.Easing.Sine.InOut,
      });
      x += radius + gap;
    }
  }

  private createModes(): void {
    const best = Number(browserStorage.get(STORAGE_KEYS.bestScore)) || 0;
    createButton(this, CENTER_X, 380, {
      width: 300,
      height: 72,
      label: 'Классика',
      fontSize: 26,
      onClick: () => {
        this.startMode(SceneKeys.Classic);
      },
    });
    this.add
      .text(CENTER_X, 434, `Не дай стакану переполниться · Рекорд: ${String(best)}`, {
        ...textStyle(15, Colors.textMuted),
        wordWrap: { width: 380 },
      })
      .setOrigin(0.5);

    const tower = loadTower(browserStorage);
    createButton(this, CENTER_X, 530, {
      width: 300,
      height: 72,
      label: tower ? 'Башня · продолжить' : 'Башня',
      fontSize: 26,
      onClick: () => {
        this.startMode(SceneKeys.Tower);
      },
    });
    const towerInfo = tower
      ? `${String(Math.floor(tower.maxHeight / PX_PER_METER))} м · ${String(totalFruitCount(tower))} фруктов · ${String(tower.score)} очков`
      : 'Бесконечный стакан без проигрыша';
    this.add.text(CENTER_X, 584, towerInfo, textStyle(15, Colors.textMuted)).setOrigin(0.5);

    if (tower) {
      createButton(this, CENTER_X, 660, {
        width: 200,
        height: 46,
        label: 'Новая башня',
        fontSize: 17,
        variant: 'secondary',
        onClick: () => {
          this.confirmNewTower();
        },
      });
    }
  }

  private startMode(key: string): void {
    this.sounds.playClick();
    this.scene.start(key);
  }

  private confirmNewTower(): void {
    this.sounds.playClick();
    const overlay = this.add
      .rectangle(CENTER_X, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.6)
      .setInteractive();

    const width = 360;
    const height = 260;
    const panel = this.add.graphics();
    panel.fillStyle(Colors.panel, 0.98);
    panel.fillRoundedRect(-width / 2, -height / 2, width, height, 24);
    panel.lineStyle(3, Colors.panelBorder, 1);
    panel.strokeRoundedRect(-width / 2, -height / 2, width, height, 24);

    const title = this.add.text(0, -80, 'Начать новую башню?', textStyle(24, Colors.text, true));
    const note = this.add.text(
      0,
      -36,
      'Текущая башня будет удалена.',
      textStyle(16, Colors.textMuted),
    );
    title.setOrigin(0.5);
    note.setOrigin(0.5);

    const dialog = this.add.container(CENTER_X, GAME_HEIGHT / 2);
    const close = (): void => {
      overlay.destroy();
      dialog.destroy();
    };
    const confirm = createButton(this, 0, 30, {
      width: 260,
      height: 56,
      label: 'Удалить и начать',
      fontSize: 19,
      onClick: () => {
        clearTower(browserStorage);
        this.startMode(SceneKeys.Tower);
      },
    });
    const cancel = createButton(this, 0, 94, {
      width: 260,
      height: 48,
      label: 'Отмена',
      fontSize: 17,
      variant: 'secondary',
      onClick: () => {
        this.sounds.playClick();
        close();
      },
    });
    dialog.add([panel, title, note, confirm, cancel]);
  }
}
