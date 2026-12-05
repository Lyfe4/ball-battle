// The Mole under ground (balls4, 2026-12-06): an uneven mound of rubble, not a clean sphere. Its
// edge is lumpy and broken but still roughly round (the body's own outline, so the fill, flash and
// outline follow it), clods and stones stick out past it, loose crumbs lie round it, and the earth
// is darker where it is freshly turned, over the crack it pushes up through. Solid, never
// see-through. The clods inside roll as it moves; the edge holds its shape, so it reads as one thing.
import type { Painter } from '../types.ts';
import { SOIL_LIT, SOIL_MID, stone } from './mole-earth.ts';
import { disc, fillEllipse, type Pt, strokePoly, TAU } from './kit.ts';

const SOIL = '#4a3020';
/** Freshly turned earth: wet and dark, round the crack. */
const SOIL_FRESH = '#33200f';
const CRACK = '#24160d';

/**
 * The mound's outline, a closed path. Its points go evenly round from the top, each in or out by up
 * to 7% of r (an outline may leave the circle by 12%, types.ts) by two waves that never line up, so
 * the lumps are uneven; fewer, bigger lumps at phone size. The curve runs through the midpoints
 * between them, each point its control, so every lump is rounded like a clod and the dips between
 * them are creases. Generated, not listed: the first script has few bytes to spare.
 */
export function moundEdge(p: Painter, r: number, simple: boolean): void {
  const n = simple ? 10 : 16;
  const at = (i: number): Pt => {
    const a = (i / n) * TAU - Math.PI / 2;
    const k = r * (1 + 0.045 * Math.sin(i * 2.6) + 0.025 * Math.cos(i * 4.1));
    return [Math.cos(a) * k, Math.sin(a) * k];
  };
  const mid = (i: number): Pt => {
    const [a, b] = [at(i), at((i + 1) % n)];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  p.moveTo(...mid(n - 1));
  for (let i = 0; i < n; i += 1) p.quadraticCurveTo(...at(i), ...mid(i));
  p.closePath();
}

/** Inside the mound: earth lit at its upper left, fresh dark earth round the crack, rolling clods. */
export function mound(p: Painter, r: number, tick: number, still: boolean, simple: boolean): void {
  p.save();
  p.beginPath();
  moundEdge(p, r, simple);
  p.clip();
  disc(p, r, 0, 0, 1.1, SOIL);
  disc(p, r, -0.1, -0.1, 0.8, SOIL_MID);
  disc(p, r, -0.24, -0.26, 0.42, SOIL_LIT, 0.75);
  // Freshly turned: dark, wet clumps heaped along the crack where it pushes up, uneven, never one
  // shape (one dark oval round the crack read as a mouth).
  const fresh = simple ? 3 : 6;
  for (let i = 0; i < fresh; i += 1) {
    const x = -0.36 + (0.76 * i) / (fresh - 1);
    const y = i % 2 === 0 ? 0.02 : -0.22;
    const size = (simple ? 0.14 : 0.1) + (i % 3) * 0.01;
    fillEllipse(p, r, x, y, size, size * 0.68, SOIL_FRESH, i - 2, 0.85);
  }
  const spin = still ? 0 : tick * 0.04;
  const clods = simple ? 6 : 11;
  for (let i = 0; i < clods; i += 1) {
    const a = (i / clods) * TAU + spin * (i % 2 === 0 ? 1 : 0.7);
    const d = 0.38 + 0.42 * (((i * 7) % 5) / 5);
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d;
    const big = simple ? 1.3 : 1;
    fillEllipse(p, r, x + 0.02, y + 0.03, 0.1 * big, 0.075 * big, SOIL, a);
    fillEllipse(p, r, x, y, 0.09 * big, 0.065 * big, i % 3 === 0 ? SOIL_LIT : SOIL_MID, a);
  }
  // The crack where it pushes up. Nothing of the mole shows: the mound alone says it is under there.
  strokePoly(
    p,
    r,
    [
      [-0.32, -0.05],
      [-0.12, -0.12],
      [0.06, -0.06],
      [0.28, -0.14],
    ],
    CRACK,
    simple ? 0.09 : 0.07,
  );
  p.restore();
}

/**
 * Over the outline: stones and clods (by turns) sticking out of the mound, evenly round it, and a
 * loose crumb or two between them; none more than 12% of r past the circle (types.ts). Fixed in
 * place, like the edge. Generated, not listed: the first script has no bytes to spare.
 */
export function moundRubble(p: Painter, r: number, simple: boolean): void {
  const n = simple ? 3 : 5;
  for (let i = 0; i < n; i += 1) {
    const a = ((i + 0.1) / n) * TAU - Math.PI / 2;
    const s = (simple ? 0.11 : 0.09) - (i % 2) * 0.01;
    for (const crumb of simple ? [0.5] : [0.35, 0.7]) {
      const c = a + (crumb / n) * TAU;
      disc(p, r, Math.cos(c) * 1.06, Math.sin(c) * 1.06, simple ? 0.045 : 0.026, SOIL_MID);
    }
    const x = Math.cos(a) * 0.94;
    const y = Math.sin(a) * 0.94;
    if (i % 2 === 0) stone(p, r, x, y, s, simple);
    else {
      fillEllipse(p, r, x + 0.015, y + 0.02, s * 1.3, s, SOIL, a);
      fillEllipse(p, r, x, y, s * 1.2, s * 0.9, SOIL_LIT, a);
    }
  }
}
