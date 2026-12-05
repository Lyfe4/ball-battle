// The Trickster (balls4): a jester. A mask split cream and gold under a three-pointed belled cap,
// a playing card tucked upright in the cap's band, diamonds on the cheeks, a knowing smile and a ruff.
// The card is its charge: it spins and fills with gold from the bottom as the trick charges;
// charged, it faces front, full, its diamond red, and gleams. The trick (it swaps places with its
// enemy) is a puff of smoke on it. Reduced motion: the card doesn't spin and the smoke holds.
import type { BallState } from '../../../sim/types.ts';
import type { BallDesign, Painter } from '../types.ts';
import { clamp01, disc, fillPoly, mirror, type Pt, strokePoly, TAU } from './kit.ts';

const SWAP_TICKS = 18;
const INK = '#2a1630';
const CREAM = '#fbf3e4';
const GOLD = '#f5b82e';
const GOLD_LIT = '#ffe7a0';
const PURPLE = '#3d2a7a';
const RED = '#d2452f';
const EMPTY = '#5a2a4a';
const SMOKE = '#ece4f2';
const SMOKE_SHADE = '#c9bcd6';

/** How far the trick has charged (0 to 1), whether it is ready, and how far through a swap's smoke. */
export function trickState(
  ball: BallState,
  tick: number,
): { charge: number; ready: boolean; swap: number | undefined } {
  const s = ball.abilityState as { readyAt?: number; swappedAt?: number };
  const readyAt = s.readyAt ?? 0;
  const from = Math.max(0, s.swappedAt ?? -1);
  const charge = clamp01((tick - from) / Math.max(1, readyAt - from));
  const at = s.swappedAt ?? -1;
  const swap = at >= 0 && tick - at < SWAP_TICKS ? (tick - at) / SWAP_TICKS : undefined;
  return { charge, ready: tick >= readyAt, swap };
}

/** One line weight for every outline: thicker at phone size. */
const lineOf = (simple: boolean): number => (simple ? 0.06 : 0.04);

/** A path through quadratic segments: a start point, then [control, end] pairs, in fractions of r. */
function curvePath(
  p: Painter,
  r: number,
  start: Pt,
  segments: readonly (readonly [Pt, Pt])[],
): void {
  p.beginPath();
  p.moveTo(start[0] * r, start[1] * r);
  for (const [c, e] of segments) p.quadraticCurveTo(c[0] * r, c[1] * r, e[0] * r, e[1] * r);
  p.closePath();
}

function fillStroke(p: Painter, r: number, fill: string, simple: boolean): void {
  p.fillStyle = fill;
  p.fill();
  p.strokeStyle = INK;
  p.lineWidth = lineOf(simple) * r;
  p.lineJoin = 'round';
  p.stroke();
}

/** A bell on a cap's tip. */
function bell(p: Painter, r: number, x: number, y: number, simple: boolean): void {
  const size = simple ? 0.085 : 0.07;
  disc(p, r, x, y, size + lineOf(simple) / 2, INK);
  disc(p, r, x, y, size, GOLD_LIT);
  if (!simple) disc(p, r, x - size * 0.3, y - size * 0.3, size * 0.3, '#ffffff', 0.8);
}

/**
 * The cap: two side points curling out and down, purple, and a gold centre point standing up, each
 * with a bell, all mirrored about the middle; then the band, gold, with studs.
 */
function cap(p: Painter, r: number, simple: boolean): void {
  for (const side of [-1, 1]) {
    curvePath(
      p,
      r,
      [side * 0.06, -0.44],
      [
        [
          [side * 0.5, -0.86],
          [side * 0.82, -0.34],
        ],
        [
          [side * 0.56, -0.56],
          [side * 0.62, -0.44],
        ],
      ],
    );
    fillStroke(p, r, PURPLE, simple);
    bell(p, r, side * 0.82, -0.32, simple);
  }
  curvePath(
    p,
    r,
    [-0.24, -0.44],
    [
      [
        [-0.16, -0.74],
        [0, -0.88],
      ],
      [
        [0.16, -0.74],
        [0.24, -0.44],
      ],
    ],
  );
  fillStroke(p, r, GOLD, simple);
  bell(p, r, 0, -0.9, simple);
  // The band, straight across and crisp, with studs.
  const band: Pt[] = [
    [-0.66, -0.48],
    [0.66, -0.48],
    [0.66, -0.36],
    [-0.66, -0.36],
  ];
  fillPoly(p, r, band, GOLD);
  strokePoly(p, r, band, INK, lineOf(simple), true);
  if (!simple) for (const x of [-0.48, -0.3, 0.3, 0.48]) disc(p, r, x, -0.42, 0.022, PURPLE);
}

/**
 * The card tucked upright in the band, centred: cream, edged in ink, filling with gold from the
 * bottom as the trick charges; its diamond red once charged. `spin` narrows it as it turns.
 */
function card(
  p: Painter,
  r: number,
  charge: number,
  ready: boolean,
  spin: number,
  simple: boolean,
): void {
  const h = simple ? 0.21 : 0.19;
  const w = h * 0.7;
  p.save();
  p.translate(0, -0.62 * r);
  p.scale(spin, 1);
  const face: Pt[] = [
    [-w, -h],
    [w, -h],
    [w, h],
    [-w, h],
  ];
  // Empty, the card is dark; the gold rises in it as the trick charges; charged, it is a clean face card.
  fillPoly(p, r, face, ready ? CREAM : EMPTY);
  const level = h - 2 * h * charge;
  if (!ready && level < h)
    fillPoly(
      p,
      r,
      [
        [-w, level],
        [w, level],
        [w, h],
        [-w, h],
      ],
      GOLD,
    );
  if (!ready && level < h && level > -h)
    strokePoly(
      p,
      r,
      [
        [-w, level],
        [w, level],
      ],
      GOLD_LIT,
      0.02,
    );
  const d = h * 0.5;
  fillPoly(
    p,
    r,
    [
      [0, -d],
      [d * 0.68, 0],
      [0, d],
      [-d * 0.68, 0],
    ],
    ready ? RED : CREAM,
    ready ? 1 : 0.55,
  );
  if (!simple) {
    const pip = (x: number, y: number): void => {
      fillPoly(
        p,
        r,
        [
          [x, y - 0.03],
          [x + 0.02, y],
          [x, y + 0.03],
          [x - 0.02, y],
        ],
        ready ? RED : CREAM,
        ready ? 1 : 0.55,
      );
    };
    pip(-w + 0.035, -h + 0.045);
    pip(w - 0.035, h - 0.045);
  }
  strokePoly(p, r, face, INK, lineOf(simple) * 0.75, true);
  p.restore();
  if (ready) {
    // The gleam: a small four-point glint at the card's upper right.
    const gx = w + 0.02;
    const gy = -0.62 - h;
    const g = simple ? 0.11 : 0.09;
    fillPoly(
      p,
      r,
      [
        [gx, gy - g],
        [gx + g * 0.22, gy - g * 0.22],
        [gx + g, gy],
        [gx + g * 0.22, gy + g * 0.22],
        [gx, gy + g],
        [gx - g * 0.22, gy + g * 0.22],
        [gx - g, gy],
        [gx - g * 0.22, gy - g * 0.22],
      ],
      '#ffffff',
    );
  }
}

/** The face, split down the middle (cream and gold), its features mirrored, and the ruff below. */
function face(p: Painter, r: number, simple: boolean): void {
  // The ruff: scallops alternating purple and gold under the chin.
  const scallops = 7;
  for (let i = 0; i < scallops; i += 1) {
    const x = -0.5 + (i / (scallops - 1)) * 1.0;
    const y = 0.74 + 0.05 * Math.abs(x);
    disc(p, r, x, y, 0.13 + lineOf(simple) / 2, INK);
    disc(p, r, x, y, 0.13, i % 2 === 0 ? PURPLE : GOLD);
  }
  const half: Pt[] = [
    [0, -0.36],
    [0.56, -0.36],
    [0.6, 0.02],
    [0.46, 0.42],
    [0.2, 0.64],
    [0, 0.7],
  ];
  fillPoly(p, r, mirror(half), CREAM);
  fillPoly(p, r, half, GOLD_LIT);
  strokePoly(p, r, [...half, ...mirror(half).reverse()], INK, lineOf(simple), true);
  for (const side of [-1, 1]) {
    // Sly eyes, arched as it smiles; a fine brow above each.
    strokePoly(
      p,
      r,
      [
        [side * 0.14, -0.1],
        [side * 0.27, -0.19],
        [side * 0.4, -0.1],
      ],
      INK,
      lineOf(simple) * 1.25,
    );
    if (!simple)
      strokePoly(
        p,
        r,
        [
          [side * 0.16, -0.27],
          [side * 0.28, -0.31],
          [side * 0.42, -0.26],
        ],
        INK,
        lineOf(simple) * 0.6,
      );
    // A diamond on each cheek, the same shape and place either side.
    const diamond: Pt[] = [
      [side * 0.3, 0.02],
      [side * 0.37, 0.12],
      [side * 0.3, 0.22],
      [side * 0.23, 0.12],
    ];
    fillPoly(p, r, diamond, side === 1 ? RED : PURPLE);
    strokePoly(p, r, diamond, INK, lineOf(simple) * 0.5, true);
  }
  // The knowing smile, its ends tucked up.
  p.beginPath();
  p.moveTo(-0.3 * r, 0.3 * r);
  p.quadraticCurveTo(0, 0.56 * r, 0.3 * r, 0.3 * r);
  p.strokeStyle = INK;
  p.lineWidth = lineOf(simple) * 1.1 * r;
  p.lineCap = 'round';
  p.stroke();
  if (!simple) {
    for (const side of [-1, 1])
      strokePoly(
        p,
        r,
        [
          [side * 0.3, 0.3],
          [side * 0.35, 0.25],
        ],
        INK,
        lineOf(simple) * 0.8,
      );
  }
}

/** The trick's smoke on the ball: puffs closing in and thinning out, kept inside the ball. */
function smoke(p: Painter, r: number, k: number, simple: boolean): void {
  const n = simple ? 7 : 11;
  const alpha = p.globalAlpha;
  p.save();
  p.beginPath();
  p.arc(0, 0, r, 0, TAU);
  p.clip();
  p.globalAlpha = alpha * 0.92 * (1 - k * k);
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * TAU + 0.4;
    const d = 0.62 + 0.15 * (i % 2) + 0.15 * k;
    const s = (0.3 + 0.08 * (i % 3)) * (1 - 0.3 * k);
    disc(p, r, Math.cos(a) * d + 0.03, Math.sin(a) * d + 0.04, s, SMOKE_SHADE);
    disc(p, r, Math.cos(a) * d, Math.sin(a) * d, s * 0.92, SMOKE);
  }
  disc(p, r, 0, 0, 0.45 * (1 - k), SMOKE, 0.9);
  p.restore();
}

export const tricksterDesign: BallDesign = {
  facing: 'none',
  draw(p, { ball, radius: r, tick, simple, still }) {
    const reduced = still === true;
    const { charge, ready, swap } = trickState(ball, tick);
    // Spinning while it charges (never thinner than a sliver), face on when ready or held still.
    const spin = ready || reduced ? 1 : Math.max(0.22, Math.abs(Math.cos(tick * 0.12)));
    face(p, r, simple);
    cap(p, r, simple);
    card(p, r, charge, ready, spin, simple);
    if (swap !== undefined) smoke(p, r, reduced ? 0.5 : swap, simple);
  },
};
