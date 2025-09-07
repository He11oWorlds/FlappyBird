import type * as Phaser from 'phaser';

export function onPointerDown(scene: Phaser.Scene, callback: () => void): void {
  scene.input.on('pointerdown', callback);
}

export function onKey(scene: Phaser.Scene, key: string, callback: () => void): void {
  const phaserKey = scene.input.keyboard?.addKey(key);
  phaserKey?.on('down', callback);
}

export function setupBirdControls(scene: Phaser.Scene, jumpCallback: () => void): void {
  // Keyboard controls
  onKey(scene, 'SPACE', jumpCallback);
  
  // Mouse and touch controls
  onPointerDown(scene, jumpCallback);
}