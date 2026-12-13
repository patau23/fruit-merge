import type { FruitDefinition } from '@/game/types/fruit';
import { createSeededRandom } from '@/game/utils/random';

/**
 * Procedural fruit artwork drawn with the Canvas 2D API.
 * Each function draws a fruit of radius `r` centred at (`cx`, `cy`).
 */

type Ctx = CanvasRenderingContext2D;

interface Palette {
  readonly light: string;
  readonly base: string;
  readonly dark: string;
}

const TAU = Math.PI * 2;

function circlePath(ctx: Ctx, cx: number, cy: number, r: number): void {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.closePath();
}

/** Glossy sphere: radial gradient lit from the top-left plus a soft outline. */
function drawSphere(ctx: Ctx, cx: number, cy: number, r: number, palette: Palette): void {
  const gradient = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r);
  gradient.addColorStop(0, palette.light);
  gradient.addColorStop(0.55, palette.base);
  gradient.addColorStop(1, palette.dark);

  circlePath(ctx, cx, cy, r);
  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.lineWidth = Math.max(1, r * 0.05);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  circlePath(ctx, cx, cy, r - ctx.lineWidth / 2);
  ctx.stroke();
}

function drawShine(ctx: Ctx, cx: number, cy: number, r: number, alpha = 0.45): void {
  ctx.save();
  ctx.translate(cx - r * 0.38, cy - r * 0.42);
  ctx.rotate(-0.6);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.26, r * 0.14, 0, 0, TAU);
  ctx.fillStyle = `rgba(255, 255, 255, ${String(alpha)})`;
  ctx.fill();
  ctx.restore();
}

/** Runs `draw` with drawing clipped to the fruit circle. */
function clipped(ctx: Ctx, cx: number, cy: number, r: number, draw: () => void): void {
  ctx.save();
  circlePath(ctx, cx, cy, r);
  ctx.clip();
  draw();
  ctx.restore();
}

/** Tiny dots (pores) scattered over citrus skin. */
function drawPores(
  ctx: Ctx,
  cx: number,
  cy: number,
  r: number,
  color: string,
  count: number,
  seed: number,
): void {
  const random = createSeededRandom(seed);
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const angle = random() * TAU;
    const distance = Math.sqrt(random()) * r * 0.9;
    ctx.beginPath();
    ctx.arc(
      cx + Math.cos(angle) * distance,
      cy + Math.sin(angle) * distance,
      r * 0.025 + random() * r * 0.02,
      0,
      TAU,
    );
    ctx.fill();
  }
}

function drawStem(
  ctx: Ctx,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  width: number,
  color = '#5b3a1e',
): void {
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.quadraticCurveTo(fromX + (toX - fromX) * 0.2, toY, toX, toY);
  ctx.lineCap = 'round';
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function drawLeaf(
  ctx: Ctx,
  x: number,
  y: number,
  length: number,
  angle: number,
  color = '#4caf50',
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.5, -length * 0.45, length, 0);
  ctx.quadraticCurveTo(length * 0.5, length * 0.45, 0, 0);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(length * 0.1, 0);
  ctx.lineTo(length * 0.85, 0);
  ctx.lineWidth = Math.max(1, length * 0.06);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.stroke();
  ctx.restore();
}

function drawBlueberry(ctx: Ctx, cx: number, cy: number, r: number): void {
  drawSphere(ctx, cx, cy, r, { light: '#9fb2f2', base: '#4a5fc1', dark: '#232d6b' });
  // Five-pointed crown on top.
  const crownY = cy - r * 0.5;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * TAU - Math.PI / 2;
    const radius = i % 2 === 0 ? r * 0.26 : r * 0.1;
    ctx.lineTo(cx + Math.cos(angle) * radius, crownY + Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fillStyle = '#1b2150';
  ctx.fill();
  drawShine(ctx, cx, cy, r, 0.35);
}

function drawCherry(ctx: Ctx, cx: number, cy: number, r: number): void {
  drawSphere(ctx, cx, cy, r, { light: '#ff8a94', base: '#d7263d', dark: '#6e0b18' });
  drawStem(ctx, cx, cy - r * 0.7, cx + r * 0.45, cy - r * 1.2, r * 0.12, '#4e7a26');
  drawShine(ctx, cx, cy, r, 0.55);
}

function drawLime(ctx: Ctx, cx: number, cy: number, r: number): void {
  drawSphere(ctx, cx, cy, r, { light: '#d3f59b', base: '#7cc242', dark: '#356b17' });
  clipped(ctx, cx, cy, r, () => {
    drawPores(ctx, cx, cy, r, 'rgba(255, 255, 255, 0.22)', 26, 3);
  });
  // Small nub on the right side.
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.95, cy - r * 0.05, r * 0.12, r * 0.09, 0, 0, TAU);
  ctx.fillStyle = '#5c9a2f';
  ctx.fill();
  drawShine(ctx, cx, cy, r);
}

function drawPlum(ctx: Ctx, cx: number, cy: number, r: number): void {
  drawSphere(ctx, cx, cy, r, { light: '#c79ae6', base: '#7b3fa0', dark: '#33124a' });
  // Suture line running down the side.
  clipped(ctx, cx, cy, r, () => {
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.05, cy - r * 0.95);
    ctx.bezierCurveTo(
      cx - r * 0.45,
      cy - r * 0.3,
      cx - r * 0.35,
      cy + r * 0.5,
      cx + r * 0.1,
      cy + r,
    );
    ctx.lineWidth = r * 0.07;
    ctx.strokeStyle = 'rgba(40, 10, 60, 0.45)';
    ctx.stroke();
  });
  drawStem(ctx, cx + r * 0.05, cy - r * 0.85, cx + r * 0.25, cy - r * 1.15, r * 0.1);
  drawShine(ctx, cx, cy, r, 0.3);
}

function drawKiwi(ctx: Ctx, cx: number, cy: number, r: number): void {
  // Cross-section: fuzzy brown skin, green flesh, pale core and a ring of seeds.
  circlePath(ctx, cx, cy, r);
  ctx.fillStyle = '#7a5a2e';
  ctx.fill();

  const flesh = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 0.86);
  flesh.addColorStop(0, '#d9f08c');
  flesh.addColorStop(1, '#5e9e2a');
  circlePath(ctx, cx, cy, r * 0.86);
  ctx.fillStyle = flesh;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = Math.max(1, r * 0.025);
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * TAU;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r * 0.3, cy + Math.sin(angle) * r * 0.3);
    ctx.lineTo(cx + Math.cos(angle) * r * 0.78, cy + Math.sin(angle) * r * 0.78);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.27, r * 0.2, 0, 0, TAU);
  ctx.fillStyle = '#f4f7dc';
  ctx.fill();

  ctx.fillStyle = '#1d1a12';
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * TAU;
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * r * 0.42, cy + Math.sin(angle) * r * 0.36);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.06, r * 0.03, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  ctx.lineWidth = Math.max(1, r * 0.05);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  circlePath(ctx, cx, cy, r - ctx.lineWidth / 2);
  ctx.stroke();
  drawShine(ctx, cx, cy, r, 0.2);
}

function drawOrange(ctx: Ctx, cx: number, cy: number, r: number): void {
  drawSphere(ctx, cx, cy, r, { light: '#ffd08a', base: '#f7941d', dark: '#a84f05' });
  clipped(ctx, cx, cy, r, () => {
    drawPores(ctx, cx, cy, r, 'rgba(150, 70, 0, 0.25)', 40, 5);
  });
  drawStem(ctx, cx, cy - r * 0.88, cx + r * 0.05, cy - r * 1.05, r * 0.08);
  drawLeaf(ctx, cx + r * 0.05, cy - r * 0.98, r * 0.5, -0.35);
  drawShine(ctx, cx, cy, r);
}

function drawApple(ctx: Ctx, cx: number, cy: number, r: number): void {
  drawSphere(ctx, cx, cy, r, { light: '#ff9b91', base: '#e53935', dark: '#7a1512' });
  // Dimple at the top.
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.78, r * 0.22, r * 0.08, 0, 0, TAU);
  ctx.fillStyle = 'rgba(80, 10, 10, 0.35)';
  ctx.fill();
  drawStem(ctx, cx, cy - r * 0.78, cx - r * 0.12, cy - r * 1.15, r * 0.08);
  drawLeaf(ctx, cx - r * 0.05, cy - r * 0.95, r * 0.55, -0.5, '#5cb85c');
  drawShine(ctx, cx, cy, r, 0.5);
}

function drawPeach(ctx: Ctx, cx: number, cy: number, r: number): void {
  drawSphere(ctx, cx, cy, r, { light: '#ffe6cf', base: '#ffab7a', dark: '#d65a3e' });
  clipped(ctx, cx, cy, r, () => {
    const blush = ctx.createRadialGradient(
      cx + r * 0.35,
      cy + r * 0.3,
      0,
      cx + r * 0.35,
      cy + r * 0.3,
      r * 0.8,
    );
    blush.addColorStop(0, 'rgba(230, 60, 70, 0.55)');
    blush.addColorStop(1, 'rgba(230, 60, 70, 0)');
    ctx.fillStyle = blush;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    ctx.beginPath();
    ctx.moveTo(cx - r * 0.05, cy - r);
    ctx.bezierCurveTo(
      cx - r * 0.35,
      cy - r * 0.4,
      cx - r * 0.3,
      cy + r * 0.2,
      cx + r * 0.05,
      cy + r * 0.5,
    );
    ctx.lineWidth = r * 0.05;
    ctx.strokeStyle = 'rgba(170, 60, 40, 0.4)';
    ctx.stroke();
  });
  drawLeaf(ctx, cx, cy - r * 0.9, r * 0.45, -0.9, '#6ab04c');
  drawShine(ctx, cx, cy, r, 0.4);
}

function drawCoconut(ctx: Ctx, cx: number, cy: number, r: number): void {
  drawSphere(ctx, cx, cy, r, { light: '#b9875b', base: '#6d4527', dark: '#2e1a0b' });
  clipped(ctx, cx, cy, r, () => {
    const random = createSeededRandom(8);
    ctx.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const angle = random() * TAU;
      const distance = Math.sqrt(random()) * r;
      const x = cx + Math.cos(angle) * distance;
      const y = cy + Math.sin(angle) * distance;
      const length = r * (0.08 + random() * 0.1);
      const tilt = angle + Math.PI / 2 + (random() - 0.5) * 0.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(tilt) * length, y + Math.sin(tilt) * length);
      ctx.lineWidth = Math.max(1, r * 0.018);
      ctx.strokeStyle = random() > 0.5 ? 'rgba(255, 220, 180, 0.18)' : 'rgba(20, 10, 0, 0.25)';
      ctx.stroke();
    }
  });
  // Three "eyes" at the top.
  ctx.fillStyle = '#26150a';
  for (const [dx, dy] of [
    [-0.18, -0.5],
    [0.18, -0.5],
    [0, -0.3],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(cx + dx * r, cy + dy * r, r * 0.085, r * 0.07, 0, 0, TAU);
    ctx.fill();
  }
  drawShine(ctx, cx, cy, r, 0.25);
}

function drawPomelo(ctx: Ctx, cx: number, cy: number, r: number): void {
  drawSphere(ctx, cx, cy, r, { light: '#fdfbd2', base: '#e9e46b', dark: '#958f22' });
  clipped(ctx, cx, cy, r, () => {
    drawPores(ctx, cx, cy, r, 'rgba(120, 110, 20, 0.2)', 60, 9);
  });
  drawStem(ctx, cx, cy - r * 0.92, cx + r * 0.03, cy - r * 1.05, r * 0.07, '#6b5a1e');
  drawLeaf(ctx, cx + r * 0.02, cy - r * 0.98, r * 0.42, -0.25, '#3f9b46');
  drawLeaf(ctx, cx - r * 0.02, cy - r * 0.98, r * 0.32, Math.PI + 0.35, '#2f8a3a');
  drawShine(ctx, cx, cy, r, 0.4);
}

function drawPumpkin(ctx: Ctx, cx: number, cy: number, r: number): void {
  drawSphere(ctx, cx, cy, r, { light: '#ffc27a', base: '#f57c1f', dark: '#8f3a05' });
  clipped(ctx, cx, cy, r, () => {
    ctx.lineWidth = r * 0.045;
    ctx.strokeStyle = 'rgba(120, 40, 0, 0.35)';
    for (const ribWidth of [0.25, 0.55, 0.85]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.05, r * ribWidth, r * 1.02, 0, 0, TAU);
      ctx.stroke();
    }
  });
  // Thick stem.
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.1, cy - r * 0.85);
  ctx.lineTo(cx - r * 0.06, cy - r * 1.12);
  ctx.lineTo(cx + r * 0.14, cy - r * 1.15);
  ctx.lineTo(cx + r * 0.1, cy - r * 0.85);
  ctx.closePath();
  ctx.fillStyle = '#5a6b23';
  ctx.fill();
  drawLeaf(ctx, cx + r * 0.08, cy - r * 0.92, r * 0.4, -0.2, '#4c8a2a');
  drawShine(ctx, cx, cy, r, 0.35);
}

const DRAWERS: Record<
  FruitDefinition['kind'],
  (ctx: Ctx, cx: number, cy: number, r: number) => void
> = {
  blueberry: drawBlueberry,
  cherry: drawCherry,
  lime: drawLime,
  plum: drawPlum,
  kiwi: drawKiwi,
  orange: drawOrange,
  apple: drawApple,
  peach: drawPeach,
  coconut: drawCoconut,
  pomelo: drawPomelo,
  pumpkin: drawPumpkin,
};

/** Extra room around the circle for stems and leaves, as a fraction of the radius. */
export const FRUIT_ART_PADDING = 0.3;

export function drawFruit(
  ctx: Ctx,
  fruit: FruitDefinition,
  cx: number,
  cy: number,
  r: number,
): void {
  DRAWERS[fruit.kind](ctx, cx, cy, r);
}
