import Phaser from 'phaser';

import { GAME_WIDTH } from '@/game/constants/display';
import { fruitTextureKey, getFruit, SPAWN_WEIGHTS } from '@/game/constants/fruits';
import { DROP_COOLDOWN_MS, KEYBOARD_AIM_SPEED } from '@/game/constants/gameplay';
import { CONTAINER, DROP_Y } from '@/game/constants/layout';
import { FRUIT_BASE_SCALE } from '@/game/entities/Fruit';
import { pickWeightedIndex } from '@/game/utils/random';

/** Small gap between a fruit and the wall, so a dropped fruit never starts inside a wall. */
const WALL_GAP = 1;
const GUIDE_DASH = 8;
const GUIDE_GAP = 8;

export interface DropCallbacks {
  /** A fruit of `level` was released at (`x`, `y`). */
  onDrop(level: number, x: number, y: number): void;
  /** The upcoming fruit (shown in the HUD preview) changed. */
  onNextChanged(level: number): void;
}

/** Keeps the aimed x position inside the container for a fruit of the given radius. */
export function clampAim(x: number, radius: number): number {
  const min = CONTAINER.left + radius + WALL_GAP;
  const max = CONTAINER.right - radius - WALL_GAP;
  return Phaser.Math.Clamp(x, min, max);
}

/**
 * Handles the fruit held above the container: aiming with mouse, touch or keyboard,
 * dropping it, the cooldown between drops and the queue of upcoming fruits.
 */
export class DropSystem {
  private currentLevel: number;
  private nextLevel: number;
  private aimX = GAME_WIDTH / 2;
  private isHolding = true;
  private isPointerDown = false;
  private enabled = true;

  private readonly held: Phaser.GameObjects.Image;
  private readonly guide: Phaser.GameObjects.Graphics;
  private readonly keys: {
    left: Phaser.Input.Keyboard.Key[];
    right: Phaser.Input.Keyboard.Key[];
  } = { left: [], right: [] };

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly callbacks: DropCallbacks,
    private readonly random: () => number = Math.random,
  ) {
    this.currentLevel = this.pickLevel();
    this.nextLevel = this.pickLevel();

    this.guide = scene.add.graphics().setDepth(1);
    this.held = scene.add.image(this.aimX, DROP_Y, fruitTextureKey(this.currentLevel));
    this.held.setScale(FRUIT_BASE_SCALE).setDepth(2);

    this.bindPointer();
    this.bindKeyboard();
    this.refreshHeld();
  }

  get upcomingLevel(): number {
    return this.nextLevel;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.isPointerDown = false;
    this.held.setVisible(enabled && this.isHolding);
    this.guide.setVisible(enabled);
  }

  update(deltaMs: number): void {
    if (!this.enabled) {
      return;
    }
    const direction =
      (this.keys.right.some((key) => key.isDown) ? 1 : 0) -
      (this.keys.left.some((key) => key.isDown) ? 1 : 0);
    if (direction !== 0) {
      this.aimX += direction * KEYBOARD_AIM_SPEED * (deltaMs / 1000);
    }
    this.refreshHeld();
  }

  private bindPointer(): void {
    const input = this.scene.input;

    input.on(Phaser.Input.Events.POINTER_MOVE, (pointer: Phaser.Input.Pointer) => {
      // On touch screens only aim while the finger is down; a mouse aims on hover.
      if (pointer.wasTouch && !pointer.isDown) {
        return;
      }
      this.aimAt(pointer);
    });

    input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
      this.isPointerDown = true;
      this.aimAt(pointer);
    });

    input.on(Phaser.Input.Events.POINTER_UP, (pointer: Phaser.Input.Pointer) => {
      // Ignore releases that did not start on the game field (e.g. on a HUD button).
      if (!this.isPointerDown) {
        return;
      }
      this.isPointerDown = false;
      this.aimAt(pointer);
      this.drop();
    });

    input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, () => {
      this.isPointerDown = false;
    });
  }

  private bindKeyboard(): void {
    const keyboard = this.scene.input.keyboard;
    if (!keyboard) {
      return;
    }
    const { KeyCodes } = Phaser.Input.Keyboard;
    this.keys.left = [keyboard.addKey(KeyCodes.LEFT), keyboard.addKey(KeyCodes.A)];
    this.keys.right = [keyboard.addKey(KeyCodes.RIGHT), keyboard.addKey(KeyCodes.D)];
    for (const code of [KeyCodes.SPACE, KeyCodes.DOWN, KeyCodes.S, KeyCodes.ENTER]) {
      keyboard.addKey(code).on(Phaser.Input.Keyboard.Events.DOWN, () => {
        this.drop();
      });
    }
  }

  private aimAt(pointer: Phaser.Input.Pointer): void {
    if (!this.enabled) {
      return;
    }
    // Convert screen coordinates to game units (the camera is zoomed by RENDER_SCALE).
    const point = pointer.positionToCamera(this.scene.cameras.main) as Phaser.Math.Vector2;
    this.aimX = point.x;
    this.refreshHeld();
  }

  private drop(): void {
    if (!this.enabled || !this.isHolding) {
      return;
    }
    const radius = getFruit(this.currentLevel).radius;
    const x = clampAim(this.aimX, radius);
    this.isHolding = false;
    this.held.setVisible(false);
    this.callbacks.onDrop(this.currentLevel, x, DROP_Y);

    this.scene.time.delayedCall(DROP_COOLDOWN_MS, () => {
      this.advanceQueue();
    });
  }

  private advanceQueue(): void {
    this.currentLevel = this.nextLevel;
    this.nextLevel = this.pickLevel();
    this.callbacks.onNextChanged(this.nextLevel);

    this.isHolding = true;
    this.held.setTexture(fruitTextureKey(this.currentLevel));
    this.held.setVisible(this.enabled);
    this.refreshHeld();

    // Small "pop in" so the new fruit is noticeable.
    this.held.setScale(0);
    this.scene.tweens.add({
      targets: this.held,
      scale: FRUIT_BASE_SCALE,
      duration: 160,
      ease: Phaser.Math.Easing.Back.Out,
    });
  }

  private refreshHeld(): void {
    const radius = getFruit(this.currentLevel).radius;
    this.aimX = clampAim(this.aimX, radius);
    this.held.setX(this.aimX);
    this.drawGuide(radius);
  }

  /** Dashed vertical line showing where the fruit will fall. */
  private drawGuide(radius: number): void {
    this.guide.clear();
    if (!this.isHolding) {
      return;
    }
    this.guide.lineStyle(2, 0xffffff, 0.25);
    for (let y = DROP_Y + radius + 4; y < CONTAINER.bottom; y += GUIDE_DASH + GUIDE_GAP) {
      this.guide.lineBetween(this.aimX, y, this.aimX, Math.min(y + GUIDE_DASH, CONTAINER.bottom));
    }
  }

  private pickLevel(): number {
    return pickWeightedIndex(SPAWN_WEIGHTS, this.random);
  }
}
