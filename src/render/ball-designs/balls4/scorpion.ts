// The Scorpion (balls4): a near-black scorpion seen from above on its amber ball, head along its
// heading. Its tail is its state: cocked back high and out to the side with the stinger glowing gold
// (ready), whipped forward past its claws (the sting), then lying back dull and rising as it
// recocks. The tail's shadow on its back shows how high it arches.
import { RECOCK_TICKS as RECOCK } from '../../../sim/balls/scorpion.ts';
import type { BallState } from '../../../sim/types.ts';
import type { BallDesign, Painter } from '../types.ts';
import { clamp01, disc, fillEllipse, fillPoly, type Pt, strokePoly, TAU } from './kit.ts';

/** How long the sting shows, in ticks. */
const STRIKE_TICKS = 12;

const DARK = '#0d0704';
const PLATE = '#2b1a10';
const LIT = '#6b4024';
const SHINE = '#ffd98a';
const LEG = '#4a2c18';
const VENOM = '#ffb820';
const HOT = '#fff0a0';
const DULL = '#5e5048';

/** How far its tail has cocked (0 to 1) and how far through a sting it is, if one is showing. */
export function tailState(
  ball: BallState,
  tick: number,
): { cock: number; strike: number | undefined } {
  const s = ball.abilityState as { readyAt?: number; stungAt?: number };
  const readyAt = s.readyAt ?? 0;
  const stungAt = s.stungAt ?? -1;
  const strike =
    stungAt >= 0 && tick - stungAt < STRIKE_TICKS ? (tick - stungAt) / STRIKE_TICKS : undefined;
  return { cock: clamp01(1 - (readyAt - tick) / RECOCK), strike };
}

type Curve = readonly [Pt, Pt, Pt];
/** The tail's line from its root to the bulb: lying back, cocked high to the side, thrown forward. */
const SPENT: Curve = [
  [-0.36, 0],
  [-0.72, 0.08],
  [-0.97, 0.02],
];
const COCKED: Curve = [
  [-0.36, 0],
  [-0.98, -0.78],
  [-0.02, -0.5],
];
const STRUCK: Curve = [
  [-0.36, 0],
  [-0.25, -0.75],
  [0.86, -0.06],
];

const mixPt = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const mixCurve = (a: Curve, b: Curve, t: number): Curve => [
  mixPt(a[0], b[0], t),
  mixPt(a[1], b[1], t),
  mixPt(a[2], b[2], t),
];
function on(c: Curve, t: number): Pt {
  const u = 1 - t;
  return [
    u * u * c[0][0] + 2 * u * t * c[1][0] + t * t * c[2][0],
    u * u * c[0][1] + 2 * u * t * c[1][1] + t * t * c[2][1],
  ];
}

/**
 * The tail: one connected chain. A continuous stroke runs from its root through every segment into
 * the bulb, so nothing ever floats apart; the segments sit on it, overlapping, growing as they rise,
 * and the bulb hangs on its end with the barb pointing on along the curve.
 */
function tail(
  p: Painter,
  r: number,
  curve: Curve,
  lift: number,
  ready: boolean,
  flash: number,
  simple: boolean,
): void {
  const n = simple ? 5 : 7;
  const grow = simple ? 1.2 : 1;
  const size = (i: number): number => (0.075 + 0.03 * (i / n) * (0.4 + 0.6 * lift)) * grow;
  const joints: Pt[] = [];
  for (let i = 0; i < n; i += 1) joints.push(on(curve, 0.04 + (0.86 * i) / (n - 1)));
  const bulbAt = on(curve, 1);
  const chain = [...joints, bulbAt];
  const bulb = size(n) * 1.25;
  // The shadow on the back, offset further the higher it arches.
  const sh = 0.03 + 0.08 * lift;
  strokePoly(
    p,
    r,
    chain.map(([x, y]): Pt => [x + sh, y + sh]),
    '#000000',
    2 * size(n - 1),
    false,
    0.22,
  );
  disc(p, r, bulbAt[0] + sh, bulbAt[1] + sh, bulb, '#000000', 0.22);
  // The spine under the segments: dark, then the plate colour, as wide as the segments.
  strokePoly(p, r, chain, DARK, 2 * size(0) + 0.05);
  strokePoly(p, r, chain, PLATE, 2 * size(0));
  // Segments, root to tip, each overlapping the last.
  joints.forEach(([x, y], i) => {
    disc(p, r, x, y, size(i) + 0.025, DARK);
    disc(p, r, x, y, size(i), PLATE);
    if (!simple) disc(p, r, x - size(i) * 0.25, y - size(i) * 0.3, size(i) * 0.42, LIT);
  });
  // The barb, pointing on from the last segment through the bulb.
  const [bx, by] = bulbAt;
  const [ax, ay] = joints[n - 1] ?? bulbAt;
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const ux = (bx - ax) / len;
  const uy = (by - ay) / len;
  if (ready) for (const k of [2.6, 1.9]) disc(p, r, bx, by, bulb * k, VENOM, 0.18);
  const tipX = bx + ux * bulb * 2.1;
  const tipY = by + uy * bulb * 2.1;
  const barb: Pt[] = [
    [bx - uy * bulb * 0.6, by + ux * bulb * 0.6],
    [tipX - uy * bulb * 0.22, tipY + ux * bulb * 0.22],
    [tipX, tipY],
    [bx + uy * bulb * 0.6, by - ux * bulb * 0.6],
  ];
  fillPoly(p, r, barb, ready || flash > 0 ? HOT : DULL);
  strokePoly(p, r, barb, DARK, simple ? 0.045 : 0.03, true);
  // The bulb, joined to the last segment (it overlaps it).
  disc(p, r, bx, by, bulb + 0.025, DARK);
  disc(p, r, bx, by, bulb, ready ? VENOM : DULL);
  if (!simple) disc(p, r, bx - bulb * 0.3, by - bulb * 0.35, bulb * 0.4, ready ? HOT : LIT, 0.9);
  if (flash > 0) disc(p, r, tipX, tipY, 0.1 * flash + 0.04, '#ffffff', flash);
}

function leg(p: Painter, r: number, from: Pt, knee: Pt, foot: Pt, simple: boolean): void {
  strokePoly(p, r, [from, knee, foot], DARK, simple ? 0.08 : 0.065);
  strokePoly(p, r, [from, knee, foot], LEG, simple ? 0.035 : 0.032);
}

/** One claw: the arm out and forward, the big chela with its two fingers parted. */
function claw(p: Painter, r: number, side: number, simple: boolean): void {
  const s = 1.2;
  const arm: Pt[] = [
    [0.36, side * 0.12],
    [0.36, side * 0.4],
    [0.52, side * 0.48],
  ];
  strokePoly(p, r, arm, DARK, simple ? 0.15 : 0.13);
  strokePoly(p, r, arm, PLATE, simple ? 0.09 : 0.08);
  const cx = 0.5;
  const cy = side * 0.44;
  fillEllipse(p, r, cx, cy, 0.17 * s, 0.11 * s, DARK, side * -0.5);
  fillEllipse(p, r, cx, cy, 0.145 * s, 0.088 * s, PLATE, side * -0.5);
  if (!simple)
    fillEllipse(p, r, cx - 0.03, cy - side * 0.03, 0.08 * s, 0.035 * s, LIT, side * -0.5);
  const outer: Pt[] = [
    [cx + 0.08 * s, cy + side * 0.02],
    [cx + 0.26 * s, cy - side * 0.04],
    [cx + 0.3 * s, cy - side * 0.14 * s],
    [cx + 0.14 * s, cy - side * 0.07],
  ];
  const inner: Pt[] = [
    [cx + 0.06 * s, cy - side * 0.08],
    [cx + 0.2 * s, cy - side * 0.2 * s],
    [cx + 0.27 * s, cy - side * 0.2 * s],
    [cx + 0.1 * s, cy - side * 0.12],
  ];
  for (const f of [outer, inner]) {
    fillPoly(p, r, f, PLATE);
    strokePoly(p, r, f, DARK, simple ? 0.04 : 0.025, true);
  }
}

function body(p: Painter, r: number, simple: boolean): void {
  // Splayed legs: the front pair reaching forward, the back pair back, knees raised.
  const legs: readonly (readonly [number, number, number, number, number])[] = simple
    ? [
        [0.2, 0.3, 0.4, 0.34, 0.58],
        [0.0, 0.02, 0.48, -0.1, 0.62],
        [-0.18, -0.3, 0.44, -0.44, 0.56],
      ]
    : [
        [0.22, 0.32, 0.38, 0.38, 0.56],
        [0.1, 0.12, 0.46, 0.04, 0.64],
        [-0.04, -0.12, 0.47, -0.22, 0.64],
        [-0.18, -0.34, 0.42, -0.48, 0.55],
      ];
  for (const side of [-1, 1]) {
    for (const [x, kx, ky, fx, fy] of legs)
      leg(p, r, [x, side * 0.12], [kx, side * ky], [fx, side * fy], simple);
  }
  for (const side of [-1, 1]) claw(p, r, side, simple);
  // The abdomen: overlapping plates, back to front, each with a lit front edge.
  const plates = simple ? [-0.36, -0.22, -0.08] : [-0.38, -0.29, -0.2, -0.11, -0.02];
  for (const x of plates) {
    const w = 0.2 + 0.08 * (1 - Math.abs(x + 0.15) * 2.5);
    fillEllipse(p, r, x, 0, 0.11, w + 0.02, DARK);
    fillEllipse(p, r, x, 0, 0.09, w, PLATE);
    if (!simple) fillEllipse(p, r, x + 0.03, -0.02, 0.03, w * 0.8, LIT, 0, 0.8);
  }
  // The head shield, a ridge and two small eyes.
  const head: Pt[] = [
    [0.02, -0.21],
    [0.3, -0.15],
    [0.42, -0.06],
    [0.42, 0.06],
    [0.3, 0.15],
    [0.02, 0.21],
  ];
  fillPoly(p, r, head, PLATE);
  strokePoly(p, r, head, DARK, simple ? 0.05 : 0.035, true);
  if (!simple) {
    fillPoly(
      p,
      r,
      [
        [0.04, -0.16],
        [0.26, -0.11],
        [0.34, -0.04],
        [0.06, -0.05],
      ],
      LIT,
      0.8,
    );
    strokePoly(
      p,
      r,
      [
        [0.06, 0],
        [0.38, 0],
      ],
      DARK,
      0.02,
      false,
      0.6,
    );
    for (const side of [-1, 1]) {
      disc(p, r, 0.3, side * 0.035, 0.022, DARK);
      disc(p, r, 0.295, side * 0.035 - 0.005, 0.008, SHINE);
    }
  }
}

/** The tail's line and how high it arches for a state: recocking, cocked, or mid-sting. */
function tailPose(
  cock: number,
  strike: number | undefined,
  still: boolean,
): { curve: Curve; lift: number; flash: number } {
  if (strike !== undefined && !still) {
    // Thrown forward fast, then settling back toward lying flat.
    const curve =
      strike < 0.4
        ? mixCurve(COCKED, STRUCK, strike / 0.4)
        : mixCurve(STRUCK, SPENT, (strike - 0.4) / 0.6);
    return { curve, lift: 1 - strike * 0.5, flash: strike < 0.5 ? 1 - strike * 2 : 0 };
  }
  if (cock >= 1) return { curve: COCKED, lift: 1, flash: 0 };
  // Recocking: rising from lying back toward cocked through the wait.
  const e = cock * cock;
  return { curve: mixCurve(SPENT, COCKED, e * 0.85), lift: e * 0.7, flash: 0 };
}

export const scorpionDesign: BallDesign = {
  facing: 'velocity',
  draw(p, { ball, radius: r, tick, simple, still }) {
    const { cock, strike } = tailState(ball, tick);
    const ready = cock >= 1 && strike === undefined;
    const { curve, lift, flash } = tailPose(cock, strike, still === true);
    p.save();
    p.beginPath();
    p.arc(0, 0, r * 0.97, 0, TAU);
    p.clip();
    p.scale(1.06, 1.06);
    body(p, r, simple);
    tail(p, r, curve, lift, ready, flash, simple);
    p.restore();
  },
};
