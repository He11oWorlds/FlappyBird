import type * as Phaser from 'phaser';

export interface PipeConfig {
  x: number;
  gapY: number;
  gapSize: number;
  width: number;
  speed: number;
}

export interface BirdConfig {
  x: number;
  y: number;
  jumpForce: number;
  size: number; // diameter in pixels for the circle texture
}

// Helper local type: "any GameObject that definitely has an x coord"
type AnyGOWithX = Phaser.GameObjects.GameObject & { x: number };

/**
 * NOTE:
 * - We keep `import type` so this module contributes **types only**.
 * - We do NOT reference the Phaser namespace at runtime (e.g., `Phaser.Math`).
 *   Use the `scene` and plain `Math` instead so this works with `import type`.
 */
export class GameHelpers {
  /**
   * Create a REAL sprite (not a Shape) by generating a circular texture,
   * then create a physics sprite from it so your Scene can type it as
   * `Phaser.Physics.Arcade.Sprite` without illegal casts.
   */
  static createBird(scene: Phaser.Scene, config: BirdConfig): Phaser.Physics.Arcade.Sprite {
  const texKey = `birdTex_${config.size}`;

  // Generate the texture once per size
  if (!scene.textures.exists(texKey)) {
    // Use add.graphics (no 'add' option) then destroy after use
    const g = scene.add.graphics({ x: 0, y: 0 });
    const r = config.size / 2;

    // body
    g.fillStyle(0xffd700, 1);
    g.fillCircle(r, r, r);

    // highlight
    g.fillStyle(0xffff99, 1);
    g.fillCircle(r - r * 0.25, r - r * 0.2, r * 0.35);

    // beak
    g.fillStyle(0xffa500, 1);
    g.fillTriangle(r + r * 0.2, r - r * 0.1, r + r * 0.9, r, r + r * 0.2, r + r * 0.1);

    g.generateTexture(texKey, config.size, config.size);
    g.destroy(); // remove from display list and free memory
  }

  const bird = scene.physics.add.sprite(config.x, config.y, texKey);
  bird.setCircle(config.size / 2);
  bird.setCollideWorldBounds(false);
  bird.body.setGravityY(300);

  return bird;
}


  /**
   * Create a pair of pipe shapes (Rectangles) with static Arcade bodies,
   * grouped inside a physics Group.
   */
  static createPipePair(scene: Phaser.Scene, config: PipeConfig): Phaser.Physics.Arcade.Group {
    const pipeGroup = scene.physics.add.group();

    // Top pipe
    const topPipe = scene.add.rectangle(
      config.x,
      config.gapY - config.gapSize / 2 - 200,
      config.width,
      400,
      0x228b22
    );
    scene.physics.add.existing(topPipe, true);
    pipeGroup.add(topPipe);

    // Bottom pipe
    const bottomPipe = scene.add.rectangle(
      config.x,
      config.gapY + config.gapSize / 2 + 200,
      config.width,
      400,
      0x228b22
    );
    scene.physics.add.existing(bottomPipe, true);
    pipeGroup.add(bottomPipe);

    // Pipe caps (cosmetic, still static bodies)
    const topCap = scene.add.rectangle(
      config.x,
      config.gapY - config.gapSize / 2 - 15,
      config.width + 10,
      30,
      0x006400
    );
    scene.physics.add.existing(topCap, true);
    pipeGroup.add(topCap);

    const bottomCap = scene.add.rectangle(
      config.x,
      config.gapY + config.gapSize / 2 + 15,
      config.width + 10,
      30,
      0x006400
    );
    scene.physics.add.existing(bottomCap, true);
    pipeGroup.add(bottomCap);

    return pipeGroup;
  }

  /**
   * Move every child in every pipe group to the left.
   * Do NOT cast to Sprite; all GameObjects here have an x we can adjust.
   */
  static movePipes(pipes: Phaser.Physics.Arcade.Group[], speed: number): void {
    for (const pipeGroup of pipes) {
      for (const child of pipeGroup.children.entries) {
        const go = child as AnyGOWithX;
        go.x -= speed;
      }
    }
  }

  /**
   * Destroy groups that are fully off-screen to the left.
   * We peek the first child’s x to decide; no Sprite cast needed.
   */
  static cleanupOffScreenPipes(pipes: Phaser.Physics.Arcade.Group[]): Phaser.Physics.Arcade.Group[] {
    return pipes.filter(pipeGroup => {
      const first = pipeGroup.children.entries[0] as AnyGOWithX | undefined;
      if (first && first.x < -100) {
        pipeGroup.destroy(true);
        return false;
      }
      return true;
    });
  }

  /**
   * Increment score when the bird has passed the first pipe in each group.
   * Uses GameObject.setData/getData which are available on GameObjects.
   */
  static checkScore(
    bird: Phaser.Physics.Arcade.Sprite,
    pipes: Phaser.Physics.Arcade.Group[],
    currentScore: number
  ): number {
    let newScore = currentScore;

    for (const pipeGroup of pipes) {
      const first = pipeGroup.children.entries[0] as AnyGOWithX & Phaser.GameObjects.GameObject | undefined;
      if (!first) continue;

      const already = first.getData('scored') === true;
      if (!already && bird.x > first.x + 25) {
        first.setData('scored', true);
        newScore++;
      }
    }

    return newScore;
  }

  /**
   * Random integer in [minY, maxY] without using Phaser namespace.
   */
  static generateRandomGapY(minY: number, maxY: number): number {
    const min = Math.ceil(minY);
    const max = Math.floor(maxY);
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
}
