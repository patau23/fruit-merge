import type Phaser from 'phaser';

import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from '@/game/constants/display';
import { CONTAINER } from '@/game/constants/layout';
import { HEIGHT_MARK_STEP_M, PX_PER_METER } from '@/game/constants/tower';
import { Colors } from '@/game/constants/theme';
import { altitudeTint, starsAlpha } from '@/game/systems/tower/altitude';
import { TextureKeys } from '@/game/utils/textures';
import { textStyle } from '@/game/utils/ui';

/** How much slower than the camera the stars move (parallax). */
const STARS_PARALLAX = 0.25;
const MARK_LABELS = 5;

/**
 * Everything drawn behind the fruits in tower mode: the sky that darkens with altitude,
 * stars, the endless container walls and height marks. Follows the camera.
 */
export class TowerBackdrop {
  private readonly background: Phaser.GameObjects.Image;
  private readonly tint: Phaser.GameObjects.Rectangle;
  private readonly stars: Phaser.GameObjects.TileSprite;
  private readonly container: Phaser.GameObjects.Graphics;
  private readonly marks: Phaser.GameObjects.Graphics;
  private readonly labels: Phaser.GameObjects.Text[] = [];
  private lastViewTop = Number.NaN;

  constructor(
    scene: Phaser.Scene,
    private readonly drawContainer: (graphics: Phaser.GameObjects.Graphics, top: number) => void,
  ) {
    this.background = scene.add
      .image(0, 0, TextureKeys.Background)
      .setOrigin(0)
      .setScale(1 / RENDER_SCALE)
      .setDepth(-30);
    this.tint = scene.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0)
      .setOrigin(0)
      .setDepth(-29);
    this.stars = scene.add
      .tileSprite(0, 0, GAME_WIDTH * RENDER_SCALE, GAME_HEIGHT * RENDER_SCALE, TextureKeys.Stars)
      .setOrigin(0)
      .setScale(1 / RENDER_SCALE)
      .setDepth(-28);
    this.container = scene.add.graphics().setDepth(-20);
    this.marks = scene.add.graphics().setDepth(-19);
    for (let i = 0; i < MARK_LABELS; i++) {
      this.labels.push(
        scene.add
          .text(0, 0, '', textStyle(11, Colors.textMuted, true))
          .setOrigin(0, 1)
          .setAlpha(0.6)
          .setDepth(-19),
      );
    }
  }

  update(viewTop: number): void {
    if (viewTop === this.lastViewTop) {
      return;
    }
    this.lastViewTop = viewTop;

    // Screen-fixed layers simply follow the camera top.
    this.background.setY(viewTop);
    this.tint.setY(viewTop);
    this.stars.setY(viewTop);

    const meters = Math.max(0, -viewTop / PX_PER_METER);
    const tint = altitudeTint(meters);
    this.tint.setFillStyle(tint.color, tint.alpha);
    this.stars.setAlpha(starsAlpha(meters));
    this.stars.tilePositionY = viewTop * STARS_PARALLAX * RENDER_SCALE;

    this.drawContainer(this.container, viewTop - 20);
    this.drawMarks(viewTop);
  }

  /** Short ticks with "N м" labels on the left wall, every HEIGHT_MARK_STEP_M metres. */
  private drawMarks(viewTop: number): void {
    const step = HEIGHT_MARK_STEP_M * PX_PER_METER;
    const viewBottom = viewTop + GAME_HEIGHT;
    // Height 0 is the container floor; marks go up from there.
    const firstIndex = Math.max(1, Math.ceil((CONTAINER.bottom - viewBottom) / step));

    this.marks.clear();
    this.marks.lineStyle(2, Colors.containerBorder, 0.5);
    for (const [i, label] of this.labels.entries()) {
      const index = firstIndex + i;
      const y = CONTAINER.bottom - index * step;
      if (y < viewTop) {
        label.setVisible(false);
        continue;
      }
      this.marks.lineBetween(CONTAINER.left, y, CONTAINER.left + 12, y);
      label
        .setText(`${String(index * HEIGHT_MARK_STEP_M)} м`)
        .setPosition(CONTAINER.left + 4, y - 3)
        .setVisible(true);
    }
  }
}
