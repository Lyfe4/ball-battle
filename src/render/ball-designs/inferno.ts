import { DROP_EVERY_TICKS } from '../../sim/balls/inferno.ts';
import { theme } from '../theme.ts';
import type { BallDesign, Painter } from './types.ts';

/** A point of the flame's outline, as fractions of r: [control x, control y, x, y]. */
type Curve = readonly [number, number, number, number];

/**
 * The flame (ADR 0100 addendum): a round base rising in curved sides to three tongues, the
 * tallest leaning a little left, so it reads as fire, not a drop (the Venom's), at every size.
 * Clockwise from the bottom, each a quadratic curve. The main tip is lifted by `flicker`.
 */
const BOTTOM = [0, 0.62] as const;
const OUTLINE: readonly Curve[] = [
  [0.56, 0.58, 0.5, 0.12],
  [0.52, -0.16, 0.3, -0.42],
  [0.26, -0.2, 0.14, -0.14],
  [0.2, -0.48, -0.04, -0.82],
  [-0.2, -0.5, -0.2, -0.22],
  [-0.3, -0.18, -0.42, -0.3],
  [-0.54, -0.08, -0.5, 0.14],
  [-0.56, 0.58, 0, 0.62],
];
/** The heart: a small flame of its own, which swells toward each drop. */
const HEART_BOTTOM = [0, 0.5] as const;
const HEART: readonly Curve[] = [
  [0.3, 0.48, 0.24, 0.2],
  [0.22, -0.02, 0.02, -0.24],
  [-0.18, 0.02, -0.24, 0.2],
  [-0.3, 0.48, 0, 0.5],
];

function shape(
  p: Painter,
  r: number,
  start: readonly [number, number],
  curves: readonly Curve[],
  scale: number,
  lift: number,
): void {
  p.beginPath();
  p.moveTo(start[0] * r * scale, start[1] * r * scale);
  for (const [cx, cy, x, y] of curves) {
    // Only the tallest tip flickers: the point highest up.
    const up = y <= -0.8 ? lift : 0;
    p.quadraticCurveTo(cx * r * scale, cy * r * scale, x * r * scale, y * r * scale - up);
  }
  p.closePath();
  p.fill();
}

/** How far toward its next drop, 0 just dropped to 1 dropping: the heart's swell. */
export function dropBuild(tick: number): number {
  const into = ((tick % DROP_EVERY_TICKS) + DROP_EVERY_TICKS) % DROP_EVERY_TICKS;
  return into / DROP_EVERY_TICKS;
}

/**
 * A flame in the dark accent with a pale yellow heart: the ball that leaves fire behind it (ADR
 * 0034). Its tallest tip flickers in steps of the sim tick, and its heart swells toward each patch
 * it drops (every 26 ticks) and shrinks back as it drops one, at every size. Reduced motion: the
 * flame holds still and the heart keeps its middle size.
 */
export const infernoDesign: BallDesign = {
  facing: 'none',
  strike: 'burn',
  draw(p, { radius: r, accent, tick, still }) {
    const moving = still !== true;
    const flicker = moving ? (Math.floor(tick / 4) % 3) * theme.infernoFlicker * r : 0;
    p.fillStyle = accent;
    shape(p, r, BOTTOM, OUTLINE, 1, flicker);
    const build = moving ? dropBuild(tick) : 0.5;
    const swell = theme.infernoHeartMin + (1 - theme.infernoHeartMin) * build;
    p.save();
    p.translate(0, 0.5 * r * (1 - swell));
    p.fillStyle = theme.infernoHeart;
    shape(p, r, HEART_BOTTOM, HEART, swell, 0);
    p.restore();
  },
};
