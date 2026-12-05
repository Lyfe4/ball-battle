// The Mole under ground (balls4, 2026-12-06): an uneven mound of rubble, not a clean sphere. Its
// edge is lumpy and broken but still roughly round (the body's own outline, so the fill, flash and
// outline follow it), clods and stones stick out past it, loose crumbs lie round it, and the earth
// is darker where it is freshly turned, over the crack it pushes up through. Solid, never
// see-through. The clods inside roll as it moves; the edge holds its shape, so it reads as one thing.
import type { Painter } from '../types.ts';
import { SOIL_LIT, SOIL_MID, stone } from './mole-earth.ts';
import { disc, fillEllipse, type Pt, strokePoly, TAU } from './kit.ts';

const CLAW = '#f6efe0';
const SOIL = '#4a3020';
/** Freshly turned earth: wet and dark, round the crack. */
const SOIL_FRESH = '#33200f';
const CRACK = '#24160d';

/**
 * The edge, as a fraction of r at evenly spaced angles from the top, clockwise: within 0.92 and
 * 1.08, the most an outline may leave the circle being 12% (types.ts). Fewer, bigger lumps at
 * phone size.
 */
const EDGE = [
  1.03, 0.95, 1.06, 0.97, 0.93, 1.05, 1.0, 0.94, 1.07, 0.96, 1.01, 0.93, 1.04, 0.97, 0.95, 1.06,
];
const EDGE_SIMPLE = [1.05, 0.94, 1.03, 0.95, 1.07, 0.96, 1.02, 0.93, 1.06, 0.95];

function edgePoints(r: number, simple: boolean): Pt[] {
  const edge = simple ? EDGE_SIMPLE : EDGE;
  return edge.map((k, i) => {
    const a = (i / edge.length) * TAU - Math.PI / 2;
    return [Math.cos(a) * k * r, Math.sin(a) * k * r];
  });
}

/**
 * The mound's outline, a closed path: a curve through the midpoints between the edge points, each
 * point its control, so every lump is rounded like a clod and the dips between them are creases.
 */
export function moundEdge(p: Painter, r: number, simple: boolean): void {
  const pts = edgePoints(r, simple);
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const last = pts[pts.length - 1] ?? [0, 0];
  const first = pts[0] ?? [0, 0];
  const start = mid(last, first);
  p.moveTo(start[0], start[1]);
  pts.forEach((pt, i) => {
    const next = pts[(i + 1) % pts.length] ?? first;
    const end = mid(pt, next);
    p.quadraticCurveTo(pt[0], pt[1], end[0], end[1]);
  });
  p.closePath();
}

/** Fresh clumps along the crack: [x, y, rx, ry, angle], in r. */
const FRESH: readonly (readonly [number, number, number, number, number])[] = [
  [-0.36, 0.02, 0.11, 0.08, 0.4],
  [-0.2, -0.22, 0.12, 0.07, -0.3],
  [-0.05, 0.03, 0.09, 0.06, 0.2],
  [0.12, -0.2, 0.1, 0.07, 0.6],
  [0.32, -0.04, 0.12, 0.08, -0.2],
  [0.4, -0.26, 0.07, 0.05, 0.1],
];
const FRESH_SIMPLE: readonly (readonly [number, number, number, number, number])[] = [
  [-0.3, 0.04, 0.14, 0.1, 0.3],
  [0.02, -0.24, 0.14, 0.09, -0.2],
  [0.34, -0.02, 0.14, 0.1, 0.2],
];

/** Inside the mound: earth lit at its upper left, fresh dark earth round the crack, rolling clods. */
export function mound(
  p: Painter,
  r: number,
  tick: number,
  still: boolean,
  claws: boolean,
  simple: boolean,
): void {
  p.save();
  p.beginPath();
  moundEdge(p, r, simple);
  p.clip();
  disc(p, r, 0, 0, 1.1, SOIL);
  disc(p, r, -0.1, -0.1, 0.8, SOIL_MID);
  disc(p, r, -0.24, -0.26, 0.42, SOIL_LIT, 0.75);
  // Freshly turned: dark, wet clumps heaped along the crack where it pushes up, uneven, never one
  // shape (one dark oval round the claws read as a mouth).
  for (const [x, y, rx, ry, a] of simple ? FRESH_SIMPLE : FRESH) {
    fillEllipse(p, r, x, y, rx, ry, SOIL_FRESH, a, 0.85);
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
  // The crack where it pushes up, and the claw tips just showing in it.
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
  if (claws) {
    for (const x of simple ? [-0.08, 0.1] : [-0.14, -0.04, 0.06, 0.16]) {
      strokePoly(
        p,
        r,
        [
          [x, -0.06],
          [x + 0.02, -0.18],
        ],
        CLAW,
        simple ? 0.06 : 0.04,
      );
    }
  }
  p.restore();
}

/** Stones and clods half out of the mound, breaking its edge: [angle from the top, size]. */
const PROUD: readonly (readonly [number, number, 'stone' | 'clod'])[] = [
  [0.55, 0.1, 'stone'],
  [2.2, 0.085, 'clod'],
  [3.5, 0.08, 'stone'],
  [4.6, 0.09, 'clod'],
  [5.6, 0.065, 'stone'],
];
const PROUD_SIMPLE: readonly (readonly [number, number, 'stone' | 'clod'])[] = [
  [0.6, 0.11, 'stone'],
  [2.6, 0.11, 'clod'],
  [4.4, 0.1, 'stone'],
];
/** Loose crumbs just outside the edge: [angle from the top, distance in r, size]. */
const CRUMBS: readonly (readonly [number, number, number])[] = [
  [0.2, 1.06, 0.028],
  [1.2, 1.05, 0.022],
  [1.7, 1.07, 0.03],
  [2.9, 1.05, 0.024],
  [3.9, 1.07, 0.026],
  [5.0, 1.05, 0.03],
  [5.9, 1.07, 0.022],
];
const CRUMBS_SIMPLE: readonly (readonly [number, number, number])[] = [
  [1.4, 1.06, 0.045],
  [3.2, 1.06, 0.045],
  [5.2, 1.06, 0.045],
];

/**
 * Over the outline: stones and clods sticking out of the mound and crumbs round it, none more than
 * 12% of r past the circle (types.ts). Fixed in place, like the edge.
 */
export function moundRubble(p: Painter, r: number, simple: boolean): void {
  const at = (angle: number, d: number): Pt => [
    Math.cos(angle - Math.PI / 2) * d,
    Math.sin(angle - Math.PI / 2) * d,
  ];
  for (const [angle, d, s] of simple ? CRUMBS_SIMPLE : CRUMBS) {
    const [x, y] = at(angle, d);
    disc(p, r, x, y, s, SOIL_MID);
  }
  for (const [angle, s, kind] of simple ? PROUD_SIMPLE : PROUD) {
    const [x, y] = at(angle, 0.94);
    if (kind === 'stone') stone(p, r, x, y, s, simple);
    else {
      fillEllipse(p, r, x + 0.015, y + 0.02, s * 1.3, s, SOIL, angle);
      fillEllipse(p, r, x, y, s * 1.2, s * 0.9, SOIL_LIT, angle);
    }
  }
}
