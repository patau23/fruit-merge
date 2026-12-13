import Phaser from 'phaser';

import { Fruit } from '@/game/entities/Fruit';
import { tryReserveMerge } from '@/game/systems/merge-rules';

type CollisionEvent =
  | Phaser.Physics.Matter.Events.CollisionStartEvent
  | Phaser.Physics.Matter.Events.CollisionActiveEvent;

/**
 * Detects touching pairs of equal fruits.
 *
 * Merges are only queued inside the collision callback and are applied later from
 * `flush()` (called from the scene's update), because adding or removing bodies while
 * Matter.js is iterating its collision pairs leads to subtle bugs.
 */
export class MergeSystem {
  private readonly queue: [Fruit, Fruit][] = [];

  constructor(
    scene: Phaser.Scene,
    private readonly onMerge: (a: Fruit, b: Fruit) => void,
  ) {
    const world = scene.matter.world;
    // `collisionactive` catches equal fruits that were already touching when one of them
    // was busy with another merge, or that started touching while the world was paused.
    world.on(Phaser.Physics.Matter.Events.COLLISION_START, this.handleCollision);
    world.on(Phaser.Physics.Matter.Events.COLLISION_ACTIVE, this.handleCollision);
  }

  flush(): void {
    for (const [a, b] of this.queue.splice(0)) {
      if (a.active && b.active) {
        this.onMerge(a, b);
      }
    }
  }

  private readonly handleCollision = (event: CollisionEvent): void => {
    for (const { bodyA, bodyB } of event.pairs) {
      const a = bodyA.gameObject;
      const b = bodyB.gameObject;
      if (a instanceof Fruit && b instanceof Fruit && tryReserveMerge(a, b)) {
        this.queue.push([a, b]);
      }
    }
  };
}
