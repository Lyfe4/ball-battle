import { theme } from '../theme.ts';
import type { BallDesign, Painter } from './types.ts';

// The boomerang (ADR 0043; its look, ADR 0100 addendum "the Boomerang, painted"): a hooked
// boomerang, one long arm and one short, thick at the elbow and tapering to round tips, painted
// teal with cream bands across each arm near its tip, on a dark edge so it reads on its turquoise
// ball and on the floor. Its centreline is a quadratic from tip A round the elbow C to tip B, as
// fractions of r.
const A = [-0.5, -0.56] as const;
const C = [-0.48, 0.62] as const;
const B = [0.62, 0.16] as const;
const STEPS = 18;

const at = (t: number): readonly [number, number] => [
  (1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0],
  (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1],
];
const tangent = (t: number): readonly [number, number] => {
  const dx = 2 * (1 - t) * (C[0] - A[0]) + 2 * t * (B[0] - C[0]);
  const dy = 2 * (1 - t) * (C[1] - A[1]) + 2 * t * (B[1] - C[1]);
  const length = Math.hypot(dx, dy) || 1;
  return [dx / length, dy / length];
};
/** Its half-width at t: thick at the elbow, tapering to each tip. */
const half = (t: number): number => 0.075 + 0.11 * (1 - Math.abs(2 * t - 1) ** 1.6);

/** The point `side` of its half-width out from the centreline at t (1 the outside of the bend). */
function aside(t: number, side: number, s: number): [number, number] {
  const [x, y] = at(t);
  const [tx, ty] = tangent(t);
  const w = half(t) * side;
  return [(x - ty * w) * s, (y + tx * w) * s];
}

/** Its outline: out along one edge, a round tip, back along the other, a round tip. */
function outline(p: Painter, s: number): void {
  p.beginPath();
  for (let k = 0; k <= STEPS; k++) {
    const [x, y] = aside(k / STEPS, 1, s);
    if (k === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  const [bx, by] = at(1);
  const [tbx, tby] = tangent(1);
  const endB = Math.atan2(tbx, -tby);
  p.arc(bx * s, by * s, half(1) * s, endB, endB + Math.PI, true);
  for (let k = STEPS; k >= 0; k--) {
    const [x, y] = aside(k / STEPS, -1, s);
    p.lineTo(x, y);
  }
  const [ax, ay] = at(0);
  const [tax, tay] = tangent(0);
  const endA = Math.atan2(-tax, tay);
  p.arc(ax * s, ay * s, half(0) * s, endA, endA + Math.PI, true);
  p.closePath();
}

/** A painted band across the arm at t, `width` along it. */
function band(p: Painter, s: number, t: number, width: number): void {
  p.beginPath();
  const corners = [
    aside(t - width, 0.98, s),
    aside(t + width, 0.98, s),
    aside(t + width, -0.98, s),
    aside(t - width, -0.98, s),
  ];
  corners.forEach(([x, y], k) => {
    if (k === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  });
  p.closePath();
  p.fill();
}

/**
 * The boomerang itself, `s` world units to one r: teal on a dark edge, a cream band near each tip
 * (two at full size). At small size, the edge is heavier and one band each. In flight its teal is
 * brighter, so it reads on the dark floor as well as the darker one does on its ball.
 */
export function drawBoomerang(p: Painter, s: number, simple: boolean, flying = false): void {
  p.lineJoin = 'round';
  outline(p, s);
  p.fillStyle = flying ? theme.boomerangFlying : theme.boomerangWood;
  p.fill();
  p.strokeStyle = theme.boomerangEdge;
  p.lineWidth = s * (simple ? 0.07 : 0.045);
  p.stroke();
  p.fillStyle = theme.boomerangBand;
  for (const t of simple ? [0.17, 0.83] : [0.13, 0.22, 0.78, 0.87]) {
    band(p, s, t, simple ? 0.04 : 0.025);
  }
}

/**
 * The boomerang it holds (ADR 0043). While it is in the air the ball shows an empty hand: a faint
 * dashed outline where it rests, until it is caught.
 */
export const boomerangDesign: BallDesign = {
  facing: 'none',
  flying: (p, s) => {
    drawBoomerang(p, s, true, true);
  },
  draw(p, { radius: r, simple, shotsOut }) {
    const s = r * theme.boomerangHeld;
    if (shotsOut === 0) {
      drawBoomerang(p, s, simple);
      return;
    }
    p.save();
    p.globalAlpha *= theme.boomerangOutAlpha;
    outline(p, s);
    p.setLineDash([r * 0.12, r * 0.1]);
    p.strokeStyle = theme.boomerangEdge;
    p.lineWidth = r * (simple ? 0.08 : 0.05);
    p.stroke();
    p.setLineDash([]);
    p.restore();
  },
};
