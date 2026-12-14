import Phaser from 'phaser';

import { RENDER_SCALE } from '@/game/constants/display';
import { fruitTextureKey, getFruit } from '@/game/constants/fruits';
import { FRUIT_PHYSICS } from '@/game/constants/gameplay';
import type { FruitDefinition } from '@/game/types/fruit';

/** Scale at which a fruit is displayed at its full size (textures are RENDER_SCALE times larger). */
export const FRUIT_BASE_SCALE = 1 / RENDER_SCALE;

/** A physical fruit inside the container. */
export class Fruit extends Phaser.Physics.Matter.Image {
  readonly definition: FruitDefinition;
  /** Scene time at which the fruit appeared. */
  readonly spawnedAt: number;
  /** Set once the fruit is queued for a merge, so it cannot take part in a second one. */
  isMerging = false;
  /** How long the fruit has continuously stayed above the danger line, in ms (classic mode). */
  timeAboveLine = 0;
  /** How long the fruit has been (nearly) motionless, in ms. */
  restingMs = 0;
  /** Frozen fruits are static bodies hidden below the screen (tower mode); they never merge. */
  isFrozen = false;

  constructor(scene: Phaser.Scene, x: number, y: number, level: number) {
    const definition = getFruit(level);
    super(scene.matter.world, x, y, fruitTextureKey(level), undefined, {
      // The body is created in texture pixels and scaled down together with the image below.
      shape: { type: 'circle', radius: definition.radius * RENDER_SCALE },
      label: 'fruit',
      ...FRUIT_PHYSICS,
    });
    this.definition = definition;
    this.spawnedAt = scene.time.now;
    this.setScale(FRUIT_BASE_SCALE);
    scene.add.existing(this);
  }

  get level(): number {
    return this.definition.level;
  }

  /** Current radius in game units (smaller than the definition while the grow tween runs). */
  get radius(): number {
    return this.definition.radius * (this.scale / FRUIT_BASE_SCALE);
  }

  /** Y coordinate of the top edge of the fruit. */
  get top(): number {
    return this.y - this.radius;
  }

  /** Current speed of the body in game units per physics step. */
  get speed(): number {
    return this.body ? (this.body as MatterJS.BodyType).speed : 0;
  }

  /** Adds a velocity change (game units per physics step), e.g. from a merge blast. */
  kick(dx: number, dy: number): void {
    const body = this.body as MatterJS.BodyType | null;
    if (!body || this.isFrozen) {
      return;
    }
    this.setVelocity(body.velocity.x + dx, body.velocity.y + dy);
    this.restingMs = 0;
  }

  /** Slows the spin by `share` (0…1); called every physics step as rolling resistance. */
  dampRoll(share: number): void {
    const body = this.body as MatterJS.BodyType | null;
    if (body && !this.isFrozen && body.angularVelocity !== 0) {
      this.setAngularVelocity(body.angularVelocity * (1 - share));
    }
  }

  /** Accumulates the time the fruit has been resting, resetting it when it moves. */
  trackRest(deltaMs: number, restSpeed: number): void {
    this.restingMs = this.speed < restSpeed ? this.restingMs + deltaMs : 0;
  }

  /** Turns the fruit into an invisible static body: a cheap floor for the fruits above. */
  freeze(): void {
    this.isFrozen = true;
    this.setStatic(true);
    this.setVisible(false);
  }
}
