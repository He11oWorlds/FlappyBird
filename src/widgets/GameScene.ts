import * as Phaser from 'phaser';
import { addText, updateText, clearTextRegistry } from './helpers/phaserHelpers';
import { setupBirdControls } from './helpers/inputHelpers';
import { soundManager } from './helpers/soundManager';
import { GameHelpers, type PipeConfig, type BirdConfig } from './helpers/gameHelpers';

type WithBody = Phaser.Types.Physics.Arcade.GameObjectWithBody;

interface SceneOpts {
  /** Called whenever the scene sets/changes the weather label */
  weatherCallback?: (name: string) => void;
}

export default class GameScene extends Phaser.Scene {
  private opts: SceneOpts;

  private bird!: Phaser.Physics.Arcade.Sprite;
  private pipes: Phaser.Physics.Arcade.Group[] = [];
  private score = 0;
  private gameOver = false;
  private gameStarted = false;
  private lastPipeTime = 0;
  private pipeInterval = 2000;
  private pipeSpeed = 2;

  // cosmetic
  private birdEye!: Phaser.GameObjects.Arc;
  private weatherText!: Phaser.GameObjects.Text;
  private controlBox!: Phaser.GameObjects.Container;

  constructor(opts: SceneOpts = {}) {
    super('GameScene');
    this.opts = opts;
  }

  // -------------------- Phaser lifecycle --------------------

  create(): void {
    soundManager.init();
    clearTextRegistry();

    this.createBackground();

    const birdConfig: BirdConfig = { x: 150, y: 300, jumpForce: -250, size: 28 };
    this.bird = GameHelpers.createBird(this, birdConfig);
    this.birdEye = this.add.circle(birdConfig.x + 8, birdConfig.y - 5, 3, 0x000000);

    this.createUI();
    setupBirdControls(this, () => this.jump());

    this.resetGame();

    // keep UI positioned on resize
    this.scale.on('resize', this.layoutUI, this);
    this.layoutUI();

    // set an initial weather label
    this.setWeatherLabel(this.randomWeatherName());
  }

  update(time: number): void {
    if (this.gameOver) return;

    // eye tracks bird
    this.birdEye.setPosition(this.bird.x + 8, this.bird.y - 5);

    if (this.gameStarted) {
      // spawn pipes
      if (time - this.lastPipeTime > this.pipeInterval) {
        this.generatePipe();
        this.lastPipeTime = time;
      }

      // move & cleanup pipes
      GameHelpers.movePipes(this.pipes, this.pipeSpeed);
      this.pipes = GameHelpers.cleanupOffScreenPipes(this.pipes);

      // scoring
      const newScore = GameHelpers.checkScore(this.bird, this.pipes, this.score);
      if (newScore > this.score) {
        this.score = newScore;
        updateText('score', `Score: ${this.score}`);
        soundManager.playScore();
      }

      // collisions
      this.checkCollisions();
    }

    // bounds check
    if (this.bird.y > this.cameras.main.height + 50 || this.bird.y < -50) {
      this.endGame();
    }
  }

  // -------------------- UI --------------------

  private createUI(): void {
    const cam = this.cameras.main;

    // score (top-left)
    addText(this, 'score', 20, 20, 'Score: 0', {
      fontSize: '26px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 5
    }).setDepth(1000);

    // instructions (top)
    addText(
      this,
      'instructions',
      cam.centerX,
      18,
      'Tap or press SPACE to keep the bird flying!',
      { fontSize: '18px', color: '#e5e7eb' }
    ).setOrigin(0.5, 0).setDepth(1000);

    // control box (auto-hide)
    this.controlBox = this.buildControlBox();
    this.time.delayedCall(3500, () => {
      this.tweens.add({ targets: this.controlBox, alpha: 0, duration: 400 });
    });

    // stats (top-right) — set position ONCE here
    const statsX = cam.width - 170;
    addText(this, 'fps', statsX, 16, 'FPS: --', { fontSize: '14px', color: '#111' }).setDepth(1000);
    addText(this, 'mobile', statsX, 36, `Mobile: ${this.isMobile()}`, { fontSize: '14px', color: '#111' }).setDepth(1000);
    addText(this, 'birdPos', statsX, 56, 'Bird: --', { fontSize: '14px', color: '#111' }).setDepth(1000);

    // only update their TEXT, not their position
    this.time.addEvent({
      delay: 150,
      loop: true,
      callback: () => {
        updateText('fps', `FPS: ${Math.round(this.game.loop.actualFps)}`);
        updateText('mobile', `Mobile: ${this.isMobile()}`);
        updateText('birdPos', `Bird: ${Math.round(this.bird.x)}, ${Math.round(this.bird.y)}`);
      }
    });

    // weather label (bottom-center)
    this.weatherText = this.add.text(0, 0, 'Weather: --', {
      fontSize: '16px',
      color: '#0f172a',
      backgroundColor: 'rgba(255,255,255,.75)',
      padding: { left: 8, right: 8, top: 4, bottom: 4 }
    }).setDepth(1000).setOrigin(0.5, 1);

    // game-over text (center) – initially hidden/empty
    addText(this, 'gameOver', cam.centerX, cam.centerY, '', {
      fontSize: '32px',
      color: '#FF0000'
    }).setOrigin(0.5);
  }

  private layoutUI = (): void => {
    const cam = this.cameras.main;
    this.controlBox.setPosition(cam.centerX, 80);
    this.weatherText.setPosition(cam.centerX, cam.height - 8);

    // (Optional) If you want top-right stats to move on resize as well,
    // you can manually reposition them here via the registry, or keep them static.
    // Keeping them static is fine for most cases.
  };

  private buildControlBox(): Phaser.GameObjects.Container {
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.65);
    g.fillRoundedRect(-110, -30, 220, 60, 8);

    const t1 = this.add.text(0, -14, 'Controls:', { fontSize: '16px', color: '#ffffff' }).setOrigin(0.5);
    const t2 = this.add.text(0, 6, 'SPACE / CLICK  →  Jump', { fontSize: '14px', color: '#e5e7eb' }).setOrigin(0.5);

    return this.add.container(0, 0, [g, t1, t2]).setDepth(1000);
  }

  private isMobile(): boolean {
    return this.cameras.main.width < 768;
  }

  private setWeatherLabel(name: string) {
    // update in-canvas label
    this.weatherText.setText(`Weather: ${name}`);
    // bubble up to React page (for the pill)
    this.opts.weatherCallback?.(name);
  }

  private randomWeatherName(): string {
    const list = ['☀️ Sunny', '☁️ Cloudy', '🌧️ Rainy', '❄️ Snowy', '🌫️ Foggy', '💨 Windy'];
    return list[Math.floor(Math.random() * list.length)];
  }

  // -------------------- World --------------------

  private createBackground(): void {
    // sky gradient
    const graphics = this.add.graphics();
    graphics.fillGradientStyle(0x87ceeb, 0x87ceeb, 0xe0f6ff, 0xe0f6ff);
    graphics.fillRect(0, 0, this.cameras.main.width, this.cameras.main.height);

    // simple clouds
    for (let i = 0; i < 5; i++) {
      const cloudX = Phaser.Math.Between(0, this.cameras.main.width);
      const cloudY = Phaser.Math.Between(50, 200);
      this.add.circle(cloudX, cloudY, 30, 0xffffff, 0.8);
      this.add.circle(cloudX + 20, cloudY, 25, 0xffffff, 0.8);
      this.add.circle(cloudX - 20, cloudY, 25, 0xffffff, 0.8);
    }

    // ground (static body)
    const ground = this.add.rectangle(
      this.cameras.main.centerX,
      this.cameras.main.height - 25,
      this.cameras.main.width,
      50,
      0x8b4513
    );
    this.physics.add.existing(ground, true);
  }

  // -------------------- Gameplay --------------------

  private jump(): void {
    if (this.gameOver) {
      this.restartGame();
      return;
    }
    if (!this.gameStarted) {
      this.startGame();
    }
    this.bird.setVelocityY(-250);
    soundManager.playJump();
  }

  private startGame(): void {
    this.gameStarted = true;
    updateText('instructions', '');
    // refresh weather at start
    this.setWeatherLabel(this.randomWeatherName());
  }

  private generatePipe(): void {
    const gapSize = 160;
    const gapY = GameHelpers.generateRandomGapY(gapSize / 2 + 60, this.cameras.main.height - gapSize / 2 - 120);

    const pipeConfig: PipeConfig = {
      x: this.cameras.main.width + 25,
      gapY,
      gapSize,
      width: 60,
      speed: this.pipeSpeed
    };

    const pipeGroup = GameHelpers.createPipePair(this, pipeConfig);
    this.pipes.push(pipeGroup);
  }

  /**
   * Use the boolean overlap overload (2 args). Typings-safe.
   */
  private checkCollisions(): void {
    for (const pipeGroup of this.pipes) {
      if (this.physics.overlap(this.bird, pipeGroup)) {
        this.endGame();
        return;
      }
    }
  }

  private endGame(): void {
    if (this.gameOver) return;

    this.gameOver = true;
    this.gameStarted = false;
    soundManager.playHit();

    updateText('gameOver', `Game Over!\nScore: ${this.score}\nTap/Space to Restart`);
  }

  private restartGame(): void {
    this.resetGame();
    updateText('gameOver', '');
    updateText('instructions', 'Tap or press SPACE to keep the bird flying!');
    // pick a new weather for the new run
    this.setWeatherLabel(this.randomWeatherName());
  }

  private resetGame(): void {
    this.score = 0;
    this.gameOver = false;
    this.gameStarted = false;
    this.lastPipeTime = 0;

    // reset bird
    this.bird.setPosition(150, 300);
    this.bird.setVelocity(0, 0);
    this.birdEye?.setPosition(this.bird.x + 8, this.bird.y - 5);

    // clear pipes
    this.pipes.forEach(group => group.destroy(true));
    this.pipes = [];

    // reset HUD
    updateText('score', 'Score: 0');
  }
}
