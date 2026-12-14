import Phaser from 'phaser';

import { RENDER_SCALE } from '@/game/constants/display';
import { Colors, FONT_FAMILY } from '@/game/constants/theme';

export function textStyle(
  fontSize: number,
  color: string,
  bold = false,
): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: FONT_FAMILY,
    fontSize: `${String(fontSize)}px`,
    fontStyle: bold ? 'bold' : 'normal',
    color,
    align: 'center',
    // Render text at screen density (cameras are zoomed by RENDER_SCALE).
    resolution: RENDER_SCALE,
  };
}

export type ButtonVariant = 'primary' | 'secondary';

export interface ButtonOptions {
  readonly width: number;
  readonly height: number;
  readonly label: string;
  readonly onClick: () => void;
  readonly variant?: ButtonVariant;
  readonly fontSize?: number;
}

const VARIANTS = {
  primary: { color: Colors.button, hover: Colors.buttonHover, text: Colors.buttonText },
  secondary: {
    color: Colors.buttonSecondary,
    hover: Colors.buttonSecondaryHover,
    text: Colors.buttonSecondaryText,
  },
} as const;

/** Pill-shaped button centred at (x, y). */
export function createButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  options: ButtonOptions,
): Phaser.GameObjects.Container {
  const { width, height } = options;
  const variant = VARIANTS[options.variant ?? 'primary'];

  const background = scene.add.graphics();
  const draw = (color: number): void => {
    background.clear();
    background.fillStyle(color, 1);
    background.fillRoundedRect(-width / 2, -height / 2, width, height, height / 2);
  };
  draw(variant.color);

  const text = scene.add
    .text(0, 0, options.label, textStyle(options.fontSize ?? 22, variant.text, true))
    .setOrigin(0.5);
  const hitArea = scene.add.zone(0, 0, width, height).setInteractive({ useHandCursor: true });
  hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => {
    draw(variant.hover);
  });
  hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => {
    draw(variant.color);
  });
  hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, options.onClick);

  return scene.add.container(x, y, [background, text, hitArea]);
}

/**
 * Round icon button centred at (x, y). `drawIcon` draws the icon around (0, 0) and is
 * called again by `redraw()` when the icon has to change (e.g. sound on/off).
 */
export function createIconButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  radius: number,
  drawIcon: (graphics: Phaser.GameObjects.Graphics) => void,
  onClick: () => void,
): { container: Phaser.GameObjects.Container; redraw: () => void } {
  const circle = scene.add
    .circle(0, 0, radius, Colors.iconButton, 0.08)
    .setStrokeStyle(2, Colors.containerBorder, 0.6);
  const icon = scene.add.graphics();
  const redraw = (): void => {
    icon.clear();
    drawIcon(icon);
  };
  redraw();

  const hitArea = scene.add.zone(0, 0, radius * 2.4, radius * 2.4);
  hitArea.setInteractive({ useHandCursor: true });
  hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, onClick);

  return { container: scene.add.container(x, y, [circle, icon, hitArea]), redraw };
}
