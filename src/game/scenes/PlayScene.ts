import Phaser from 'phaser';

import { GameEvents } from '@/game/constants/events';
import { MERGE_GROW_MS, MERGE_START_SCALE, ROLLING_DAMPING } from '@/game/constants/gameplay';
import { CONTAINER, CONTAINER_WIDTH } from '@/game/constants/layout';
import { SceneKeys } from '@/game/constants/scene-keys';
import { Colors } from '@/game/constants/theme';
import { Fruit, FRUIT_BASE_SCALE } from '@/game/entities/Fruit';
import { type DropOptions, DropSystem } from '@/game/systems/DropSystem';
import { EffectsSystem } from '@/game/systems/EffectsSystem';
import { type BlastSource, blastKick } from '@/game/systems/blast';
import { resolveMerge } from '@/game/systems/merge-rules';
import { MergeSystem } from '@/game/systems/MergeSystem';
import { SoundSystem } from '@/game/systems/SoundSystem';
import type { HudState } from '@/game/types/game';
import { setupCamera } from '@/game/utils/camera';

/** Data passed to the UIScene so it knows which play scene it belongs to. */
export interface HudLaunchData {
  readonly playSceneKey: string;
}

/**
 * Shared base of the game modes: fruits, dropping, merging, effects and sound.
 * Each mode (ClassicScene, TowerScene) adds its own container, scoring and rules.
 */
export abstract class PlayScene extends Phaser.Scene {
  // Scene instances are reused on restart, so state is (re)initialised in setupPlay().
  protected fruits = new Set<Fruit>();
  protected drop!: DropSystem;
  protected sounds!: SoundSystem;
  protected effects!: EffectsSystem;
  private merges!: MergeSystem;

  /** Snapshot for the HUD when it (re)starts. */
  abstract getHudState(): HudState;

  /** Called with the points of every merge. */
  protected abstract addScore(points: number): void;

  restartGame(): void {
    this.scene.restart();
  }

  goToMenu(): void {
    this.scene.stop(SceneKeys.UI);
    this.scene.start(SceneKeys.Menu);
  }

  /** Sets up the camera and the shared systems. Call at the start of create(). */
  protected setupPlay(dropOptions: DropOptions = {}): void {
    this.fruits = new Set();
    setupCamera(this);

    this.sounds = new SoundSystem(this.sound);
    this.effects = new EffectsSystem(this);
    this.merges = new MergeSystem(this, (a, b) => {
      this.mergeFruits(a, b);
    });
    // Once per physics step (not per frame), so it does not depend on the screen's refresh rate.
    // The world drops its listeners when the scene shuts down.
    this.matter.world.on(Phaser.Physics.Matter.Events.BEFORE_UPDATE, () => {
      for (const fruit of this.fruits) {
        fruit.dampRoll(ROLLING_DAMPING);
      }
    });
    this.drop = new DropSystem(
      this,
      {
        onDrop: (level, x, y) => {
          this.spawnFruit(level, x, y);
          this.sounds.playDrop();
        },
        onNextChanged: (level) => {
          this.events.emit(GameEvents.NextFruitChanged, level);
        },
      },
      dropOptions,
    );
  }

  /** (Re)starts the HUD on top of this scene. Call at the end of create(). */
  protected launchHud(): void {
    const data: HudLaunchData = { playSceneKey: this.scene.key };
    this.scene.launch(SceneKeys.UI, data);
  }

  /** Per-frame shared logic. Call from update() while the game is running. */
  protected updatePlay(deltaMs: number): void {
    this.drop.update(deltaMs);
    this.merges.flush();
  }

  protected spawnFruit(level: number, x: number, y: number): Fruit {
    const fruit = new Fruit(this, x, y, level);
    this.fruits.add(fruit);
    return fruit;
  }

  protected removeFruit(fruit: Fruit): void {
    this.fruits.delete(fruit);
    fruit.destroy();
  }

  /** Draws the container outline with its side walls reaching up to `top`. */
  protected drawContainer(graphics: Phaser.GameObjects.Graphics, top: number): void {
    const { left, right, bottom } = CONTAINER;
    graphics.clear();
    graphics.fillStyle(Colors.containerFill, 0.06);
    graphics.fillRoundedRect(left, top, CONTAINER_WIDTH, bottom - top, {
      tl: 0,
      tr: 0,
      bl: 18,
      br: 18,
    });
    graphics.lineStyle(6, Colors.containerBorder, 0.9);
    graphics.beginPath();
    graphics.moveTo(left - 3, top);
    graphics.lineTo(left - 3, bottom - 15);
    graphics.arc(left + 15, bottom - 15, 18, Math.PI, Math.PI / 2, true);
    graphics.lineTo(right - 15, bottom + 3);
    graphics.arc(right - 15, bottom - 15, 18, Math.PI / 2, 0, true);
    graphics.lineTo(right + 3, top);
    graphics.strokePath();
  }

  private mergeFruits(a: Fruit, b: Fruit): void {
    const x = (a.x + b.x) / 2;
    const y = (a.y + b.y) / 2;
    const { level, definition } = a;
    // Room the pair took up, measured from its centre: where the blast starts at full strength.
    const pairExtent = Math.hypot(a.x - b.x, a.y - b.y) / 2 + definition.radius;
    this.removeFruit(a);
    this.removeFruit(b);

    const outcome = resolveMerge(level);
    this.addScore(outcome.points);

    if (outcome.kind === 'vanish') {
      // Two of the largest fruits: the strongest pop in the game.
      this.blast({ x, y, radius: pairExtent, level: level + 1 });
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

    const blastRadius = Math.max(radius, pairExtent);
    this.blast({ x: merged.x, y: merged.y, radius: blastRadius, level: outcome.level }, merged);
    this.effects.merge(merged.x, merged.y, radius, color, outcome.level, outcome.points);
    this.sounds.playMerge(outcome.level);
  }

  /** Pushes the fruits around a merge away from it; bigger merges push harder and further. */
  private blast(source: BlastSource, exclude?: Fruit): void {
    for (const fruit of this.fruits) {
      if (fruit === exclude || fruit.isFrozen || fruit.isMerging) {
        continue;
      }
      const kick = blastKick(source, { x: fruit.x, y: fruit.y, radius: fruit.radius });
      if (kick) {
        fruit.kick(kick.x, kick.y);
      }
    }
  }
}
