// The Mole's earth (balls4): its hole's rim, its stones, and the earth it throws (the mound under
// ground is mole-mound.ts).
import type { Painter } from '../types.ts';
import { disc, fillEllipse, fillPoly, type Pt } from './kit.ts';

const SOIL = '#4a3020';
export const SOIL_MID = '#6e4a30';
export const SOIL_LIT = '#93683f';
const STONE = '#8e8c88';
const STONE_LIT = '#c9c5bd';
const STONE_DARK = '#4b4946';

/** A grey stone, its dark edge and (in full detail) a lit face. */
export function stone(
  p: Painter,
  r: number,
  x: number,
  y: number,
  s: number,
  simple: boolean,
): void {
  fillEllipse(p, r, x, y, s * 1.25 + 0.02, s + 0.02, STONE_DARK, 0.3);
  fillEllipse(p, r, x, y, s * 1.25, s, STONE, 0.3);
  if (!simple) fillEllipse(p, r, x - s * 0.35, y - s * 0.35, s * 0.5, s * 0.3, STONE_LIT, 0.3);
}

/** The rim of its hole: earth heaped in a band, crumbs on top, a few stones. */
export function rim(p: Painter, r: number, top: number, simple: boolean): void {
  const wave: Pt[] = [];
  for (let i = 0; i <= 10; i += 1) {
    const x = -1.1 + i * 0.22;
    wave.push([x, top + (i % 2 === 0 ? 0 : -0.05) + Math.abs(x) * 0.12]);
  }
  fillPoly(p, r, [...wave, [1.1, 1.1], [-1.1, 1.1]], SOIL);
  fillPoly(
    p,
    r,
    [
      ...wave,
      ...wave
        .slice()
        .reverse()
        .map(([x, yy]): Pt => [x, yy + 0.09]),
    ],
    SOIL_MID,
  );
  if (!simple) {
    for (const [x, yy, s] of [
      [-0.75, 0.1, 0.05],
      [-0.35, 0.05, 0.035],
      [0.1, 0.07, 0.045],
      [0.55, 0.03, 0.04],
      [0.85, 0.12, 0.035],
      [-0.1, 0.24, 0.03],
      [0.4, 0.26, 0.04],
    ] as const) {
      disc(p, r, x, top + yy, s, SOIL_LIT);
    }
  }
  stone(p, r, -0.55, top + 0.28, simple ? 0.08 : 0.07, simple);
  stone(p, r, 0.3, top + 0.34, 0.06, simple);
  if (!simple) stone(p, r, 0.78, top + 0.22, 0.05, simple);
}

/** Earth thrown out of the hole as it bursts up, inside the ball (the court adds the spray). */
export function thrown(p: Painter, r: number, k: number, simple: boolean): void {
  const n = simple ? 6 : 10;
  for (let i = 0; i < n; i += 1) {
    // Two fans of earth out of the hole's corners, up and out past its face.
    const side = i % 2 === 0 ? -1 : 1;
    const a = -Math.PI / 2 + side * (0.75 + 0.7 * (Math.floor(i / 2) / Math.max(1, n / 2 - 1)));
    const d = 0.2 + 0.6 * k + 0.08 * (i % 3);
    disc(
      p,
      r,
      side * 0.45 + Math.cos(a) * d,
      0.5 + Math.sin(a) * d,
      (simple ? 0.1 : 0.075) * (1 - k * 0.4),
      i % 3 === 0 ? SOIL_MID : SOIL_LIT,
      1 - k * 0.8,
    );
  }
}
