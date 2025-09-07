import type * as Phaser from 'phaser';

// Named text registry
const textRegistry: Record<string, Phaser.GameObjects.Text> = {};

export function addText(
  scene: Phaser.Scene,
  name: string,
  x: number,
  y: number,
  content: string,
  style?: Phaser.Types.GameObjects.Text.TextStyle
): Phaser.GameObjects.Text {
  const defaultStyle: Phaser.Types.GameObjects.Text.TextStyle = {
    fontSize: '32px',
    color: '#ffffff',
    fontFamily: 'Arial',
    stroke: '#000000',
    strokeThickness: 4
  };
  const t = scene.add.text(x, y, content, { ...defaultStyle, ...style });
  textRegistry[name] = t;
  return t;
}

export function updateText(name: string, newContent: string): void {
  if (textRegistry[name]) {
    textRegistry[name].setText(newContent);
  }
}

export function getText(name: string): Phaser.GameObjects.Text | undefined {
  return textRegistry[name];
}

export function clearTextRegistry(): void {
  Object.keys(textRegistry).forEach(key => {
    delete textRegistry[key];
  });
}