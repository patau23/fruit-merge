import Phaser from 'phaser';

import { GAME_HEIGHT, GAME_WIDTH } from '@/game/constants/display';
import { GameEvents } from '@/game/constants/events';
import { WALL_FRICTION } from '@/game/constants/gameplay';
import { CONTAINER, CONTAINER_WIDTH, WALL_THICKNESS } from '@/game/constants/layout';
import { SceneKeys } from '@/game/constants/scene-keys';
import {
  AUTOSAVE_INTERVAL_MS,
  FLOOR_THICKNESS,
  PX_PER_METER,
  REST_SPEED,
  SETTLE_TIME_MS,
} from '@/game/constants/tower';
import type { Fruit } from '@/game/entities/Fruit';
import { PlayScene } from '@/game/scenes/PlayScene';
import type { DropOptions } from '@/game/systems/DropSystem';
import { TowerBackdrop } from '@/game/systems/tower/TowerBackdrop';
import { archiveRecord, loadTower, storeTower, type TowerSave } from '@/game/systems/tower/save';
import { classifyFruit, followViewTop, zoneLines } from '@/game/systems/tower/zones';
import type { HudState } from '@/game/types/game';
import { browserStorage } from '@/game/utils/storage';

/** Side walls are much taller than the screen and re-centred on the camera every frame. */
const WALL_HEIGHT = GAME_HEIGHT * 5;

/**
 * Tower mode: an endless container without losing. The camera follows the top of the
 * tower upwards; fruits that leave the screen are frozen and then archived out of sight
 * (see constants/tower.ts). The whole tower is saved between sessions.
 */
export class TowerScene extends PlayScene {
  private viewTop = 0;
  private score = 0;
  /** Highest tower top reached, in game units above the container floor. */
  private maxHeight = 0;
  private archive: number[] = [];
  private shownMeters = -1;

  private backdrop!: TowerBackdrop;
  private leftWall!: MatterJS.BodyType;
  private rightWall!: MatterJS.BodyType;
  private floor!: MatterJS.BodyType;

  constructor() {
    super(SceneKeys.Tower);
  }

  create(): void {
    const save = loadTower(browserStorage);
    this.viewTop = save?.viewTop ?? 0;
    this.score = save?.score ?? 0;
    this.maxHeight = save?.maxHeight ?? 0;
    this.archive = save ? [...save.archive] : [];
    this.shownMeters = -1;

    this.backdrop = new TowerBackdrop(this, (graphics, top) => {
      this.drawContainer(graphics, top);
    });

    const dropOptions: DropOptions = save
      ? {
          getViewTop: () => this.viewTop,
          initialLevels: { current: save.currentLevel, next: save.nextLevel },
        }
      : { getViewTop: () => this.viewTop };
    this.setupPlay(dropOptions);
    this.createWalls();
    if (save) {
      this.restoreFruits(save);
    }
    this.followCamera(0);

    this.setupAutosave();
    this.launchHud();
  }

  override update(_time: number, delta: number): void {
    this.updatePlay(delta);
    this.updateZones(delta);
    this.followCamera(delta);
  }

  getHudState(): HudState {
    return { score: this.score, info: this.heightText(), nextLevel: this.drop.upcomingLevel };
  }

  override goToMenu(): void {
    // Save while the fruits still exist: on shutdown their bodies are already destroyed.
    this.saveTower();
    super.goToMenu();
  }

  protected addScore(points: number): void {
    this.score += points;
    this.events.emit(GameEvents.ScoreChanged, this.score);
  }

  private heightText(): string {
    return `Высота: ${String(Math.floor(this.maxHeight / PX_PER_METER))} м`;
  }

  private createWalls(): void {
    const options = { isStatic: true, label: 'wall', friction: WALL_FRICTION };
    const half = WALL_THICKNESS / 2;
    this.leftWall = this.matter.add.rectangle(
      CONTAINER.left - half,
      0,
      WALL_THICKNESS,
      WALL_HEIGHT,
      options,
    );
    this.rightWall = this.matter.add.rectangle(
      CONTAINER.right + half,
      0,
      WALL_THICKNESS,
      WALL_HEIGHT,
      options,
    );
    // The container floor at first; later it rises to the archive line, always out of sight.
    this.floor = this.matter.add.rectangle(
      GAME_WIDTH / 2,
      CONTAINER.bottom + FLOOR_THICKNESS / 2,
      CONTAINER_WIDTH + WALL_THICKNESS * 2,
      FLOOR_THICKNESS,
      { ...options, label: 'floor' },
    );
  }

  private restoreFruits(save: TowerSave): void {
    for (const record of save.fruits) {
      const fruit = this.spawnFruit(record.level, record.x, record.y);
      fruit.setRotation(record.angle);
      if (record.frozen) {
        fruit.freeze();
      }
    }
  }

  /** Freezes and archives fruits below the screen. Nothing here is ever visible. */
  private updateZones(deltaMs: number): void {
    const lines = zoneLines(this.viewTop);
    for (const fruit of this.fruits) {
      if (!fruit.isFrozen) {
        fruit.trackRest(deltaMs, REST_SPEED);
      }
      const action = classifyFruit(fruit, lines);
      if (action === 'freeze') {
        fruit.freeze();
      } else if (action === 'archive') {
        this.archive.push(...archiveRecord(fruit.level, fruit.x, fruit.y, fruit.rotation));
        this.removeFruit(fruit);
      }
    }

    // Safety floor right under the frozen layer: catches anything that slips through a gap.
    const floorTop = Math.min(lines.archive, CONTAINER.bottom);
    this.moveStaticBody(this.floor, GAME_WIDTH / 2, floorTop + FLOOR_THICKNESS / 2);
  }

  /** Top of the settled part of the tower, or null if nothing has settled yet. */
  private pileTop(): number | null {
    let top: number | null = null;
    for (const fruit of this.fruits) {
      if (!fruit.isFrozen && !fruit.isMerging && fruit.restingMs >= SETTLE_TIME_MS) {
        top = top === null ? fruit.top : Math.min(top, fruit.top);
      }
    }
    return top;
  }

  private followCamera(deltaMs: number): void {
    const pileTop = this.pileTop();
    if (pileTop !== null) {
      this.maxHeight = Math.max(this.maxHeight, CONTAINER.bottom - pileTop);
    }
    this.viewTop = followViewTop(this.viewTop, pileTop, deltaMs);

    this.cameras.main.centerOn(GAME_WIDTH / 2, this.viewTop + GAME_HEIGHT / 2);
    const wallY = this.viewTop + GAME_HEIGHT / 2;
    this.moveStaticBody(this.leftWall, this.leftWall.position.x, wallY);
    this.moveStaticBody(this.rightWall, this.rightWall.position.x, wallY);
    this.backdrop.update(this.viewTop);

    const meters = Math.floor(this.maxHeight / PX_PER_METER);
    if (meters !== this.shownMeters) {
      this.shownMeters = meters;
      this.events.emit(GameEvents.InfoChanged, this.heightText());
    }
  }

  private moveStaticBody(body: MatterJS.BodyType, x: number, y: number): void {
    this.matter.body.setPosition(body, this.matter.vector.create(x, y), false);
  }

  private setupAutosave(): void {
    const save = (): void => {
      this.saveTower();
    };
    const onVisibilityChange = (): void => {
      if (document.visibilityState === 'hidden') {
        save();
      }
    };

    this.time.addEvent({ delay: AUTOSAVE_INTERVAL_MS, loop: true, callback: save });
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', save);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', save);
    });
  }

  private saveTower(): void {
    storeTower(browserStorage, {
      score: this.score,
      maxHeight: this.maxHeight,
      viewTop: this.viewTop,
      currentLevel: this.drop.heldLevel,
      nextLevel: this.drop.upcomingLevel,
      fruits: [...this.fruits].map((fruit: Fruit) => ({
        level: fruit.level,
        x: fruit.x,
        y: fruit.y,
        angle: fruit.rotation,
        frozen: fruit.isFrozen,
      })),
      archive: this.archive,
    });
  }
}
