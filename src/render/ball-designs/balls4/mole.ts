// The Mole (balls4). Above ground: a velvet-brown mole with big pink
// digging claws, a tiny pink snout and small eyes. Under ground (`underground`: drawn solid, never
// see-through): an uneven mound of rubble (mole-mound.ts), its clods rolling as it moves, the claw tips showing.
// Bursting up: earth flying out of the hole (and a spray on the court).
import type { BallDesign, Painter } from '../types.ts';
import { DIG_EVERY_TICKS as EVERY } from '../../../sim/balls/mole.ts';
import type { BallState } from '../../../sim/types.ts';
import { rim, SOIL_LIT, SOIL_MID, thrown } from './mole-earth.ts';
import { mound, moundEdge, moundRubble } from './mole-mound.ts';
import { clamp01, disc, fillEllipse, inBall, strokePoly } from './kit.ts';

const BURST_TICKS = 16;

const FUR_DARK = '#5e4436';
const FUR_LIGHT = '#c4a18a';
const SHEEN = '#e2c7b3';
const PINK = '#f4a6b8';
const PINK_DARK = '#c76f86';
const CLAW = '#f6efe0';
const CLAW_LINE = '#9c7f66';
const EYE = '#1a110c';

export function moleState(
  ball: BallState,
  tick: number,
): { digging: boolean; burst: number | undefined; charge: number } {
  const s = ball.abilityState as { digging?: boolean; burstAt?: number; nextDig?: number };
  const burstAt = s.burstAt ?? -1;
  const burst =
    burstAt >= 0 && tick - burstAt < BURST_TICKS ? (tick - burstAt) / BURST_TICKS : undefined;
  return {
    digging: s.digging === true,
    burst,
    charge: clamp01(1 - ((s.nextDig ?? 0) - tick) / EVERY),
  };
}

/**
 * A digging paw, turned outward: a broad, flat, spade-like palm, and long curved pale claws off its
 * top edge, bending outward (five; three thick ones at phone size). Drawn upright at (x, y), claws up;
 * `side` mirrors it, `size` scales it, `angle` tilts it.
 */
function paw(
  p: Painter,
  r: number,
  x: number,
  y: number,
  side: number,
  size: number,
  simple: boolean,
  angle = 0,
): void {
  p.save();
  p.translate(x * r, y * r);
  p.rotate(angle);
  p.scale(side * size, size);
  const line = simple ? 0.04 : 0.026;
  // Claws first, so the palm's edge covers their roots.
  const claws = simple ? [-0.12, 0, 0.12] : [-0.152, -0.076, 0, 0.076, 0.152];
  claws.forEach((cx, i) => {
    const t = claws.length === 1 ? 0 : i / (claws.length - 1);
    const bend = 0.02 + 0.07 * t;
    const length = (simple ? 0.22 : 0.25) - 0.08 * Math.abs(t - 0.5);
    const half = simple ? 0.055 : 0.04;
    p.beginPath();
    p.moveTo((cx - half) * r, -0.04 * r);
    p.quadraticCurveTo(
      (cx - half + bend * 0.4) * r,
      -(0.04 + length * 0.7) * r,
      (cx + bend) * r,
      -(0.04 + length) * r,
    );
    p.quadraticCurveTo(
      (cx + half + bend * 0.5) * r,
      -(0.04 + length * 0.55) * r,
      (cx + half) * r,
      -0.04 * r,
    );
    p.closePath();
    p.fillStyle = CLAW;
    p.fill();
    p.strokeStyle = CLAW_LINE;
    p.lineWidth = line * r;
    p.lineJoin = 'round';
    p.stroke();
  });
  // The palm: broad and flat, wider than it is tall, its lower edge rounded like a spade.
  p.beginPath();
  p.moveTo(-0.2 * r, -0.06 * r);
  p.lineTo(0.2 * r, -0.06 * r);
  p.quadraticCurveTo(0.22 * r, 0.04 * r, 0.13 * r, 0.09 * r);
  p.quadraticCurveTo(0, 0.13 * r, -0.13 * r, 0.09 * r);
  p.quadraticCurveTo(-0.22 * r, 0.04 * r, -0.2 * r, -0.06 * r);
  p.closePath();
  p.fillStyle = PINK;
  p.fill();
  p.strokeStyle = PINK_DARK;
  p.lineWidth = line * 1.3 * r;
  p.stroke();
  if (!simple) {
    // One crease across the flat palm.
    strokePoly(
      p,
      r,
      [
        [-0.12, 0.05],
        [0, 0.065],
        [0.12, 0.05],
      ],
      PINK_DARK,
      0.016,
      false,
      0.7,
    );
  }
  p.restore();
}

/** The face: a velvet head, a lighter muzzle, beady eyes, a tiny pink snout and whiskers. */
function face(p: Painter, r: number, cy: number, scale: number, simple: boolean): void {
  const y = (v: number) => cy + v * scale;
  const s = (v: number) => v * scale;
  // Velvet sheen across the crown, fur tufts at the cheeks.
  if (!simple) {
    strokePoly(
      p,
      r,
      [
        [s(-0.5), y(-0.52)],
        [s(-0.2), y(-0.68)],
        [s(0.15), y(-0.66)],
      ],
      SHEEN,
      0.07,
      false,
      0.3,
    );
    for (const side of [-1, 1]) {
      for (const [x, yy, a] of [
        [0.62, -0.1, 0.4],
        [0.66, 0.08, 0.2],
        [0.58, 0.26, 0.0],
      ] as const) {
        strokePoly(
          p,
          r,
          [
            [side * s(x), y(yy)],
            [side * s(x + 0.1), y(yy - a * 0.2)],
          ],
          FUR_DARK,
          0.03,
          false,
          0.7,
        );
      }
    }
  }
  fillEllipse(p, r, 0, y(0.14), s(0.42), s(0.3), FUR_LIGHT);
  // Small eyes, deep in the fur.
  for (const side of [-1, 1]) {
    disc(p, r, side * s(0.3), y(-0.14), s(simple ? 0.085 : 0.065), EYE);
    if (!simple) disc(p, r, side * s(0.3) - s(0.02), y(-0.16), s(0.02), '#ffffff', 0.9);
  }
  // Whiskers.
  if (!simple) {
    for (const side of [-1, 1]) {
      for (const dy of [-0.06, 0.02, 0.1]) {
        strokePoly(
          p,
          r,
          [
            [side * s(0.14), y(0.12 + dy * 0.4)],
            [side * s(0.52), y(0.08 + dy)],
          ],
          '#f3e6dc',
          0.012,
          false,
          0.8,
        );
      }
    }
  }
  // The snout: a little pink nub with two nostrils.
  fillEllipse(p, r, 0, y(0.1), s(0.13), s(0.095), PINK_DARK);
  fillEllipse(p, r, 0, y(0.09), s(0.115), s(0.08), PINK);
  if (!simple) {
    disc(p, r, -s(0.04), y(0.1), s(0.018), PINK_DARK);
    disc(p, r, s(0.04), y(0.1), s(0.018), PINK_DARK);
    fillEllipse(p, r, -s(0.03), y(0.055), s(0.04), s(0.018), '#ffd3dd');
  }
  // A small mouth under it.
  strokePoly(
    p,
    r,
    [
      [-s(0.07), y(0.25)],
      [0, y(0.22)],
      [s(0.07), y(0.25)],
    ],
    FUR_DARK,
    simple ? 0 : 0.02,
  );
}

interface Pose {
  readonly rimTop: number;
  readonly faceY: number;
  readonly faceScale: number;
  readonly hands: readonly [number, number, number, number];
}

/** The mole upright, peeking out of its hole at the bottom of the ball. */
function peeking(pose: Pose): BallDesign {
  return {
    facing: 'none',
    underground: true,
    // Under ground its body is the mound's lumpy edge; above it, the plain circle.
    outline(p, { ball, radius: r, tick, simple }) {
      if (moleState(ball, tick).digging) moundEdge(p, r, simple);
      else p.arc(0, 0, r, 0, Math.PI * 2);
    },
    over(p, { ball, radius: r, tick, simple }) {
      if (moleState(ball, tick).digging) moundRubble(p, r, simple);
    },
    draw(p, { ball, radius: r, tick, simple, still }) {
      const { digging, burst, charge } = moleState(ball, tick);
      if (digging) {
        mound(p, r, tick, still === true, true, simple);
        return;
      }
      inBall(p, r, () => {
        face(p, r, pose.faceY, pose.faceScale, simple);
        rim(p, r, pose.rimTop, simple);
        // Clods kicked up beside its claws as its next dive nears: one, two, three.
        const kicked = Math.floor(charge * 3.99);
        for (let i = 0; i < kicked; i += 1) {
          for (const side of [-1, 1])
            disc(
              p,
              r,
              side * (0.2 + i * 0.09),
              pose.rimTop - 0.05 - i * 0.07,
              simple ? 0.065 : 0.05,
              i === 2 ? SOIL_MID : SOIL_LIT,
            );
        }
        const [hx, hy, size, tilt] = pose.hands;
        for (const side of [-1, 1]) paw(p, r, side * hx, hy, side, size, simple, side * tilt);
        if (burst !== undefined && still !== true) thrown(p, r, burst, simple);
      });
    },
  };
}

/**
 * The Mole: a velvet-brown mole peeking out of its hole at the bottom of the ball, its broad digging
 * paws on the rim, a tiny pink snout and small eyes. As its next dive nears it kicks up clods; under
 * ground it is a solid, uneven mound of rubble (mole-mound.ts): a lumpy edge, stones and clods
 * sticking out, crumbs round it, darker where freshly turned, its claw tips in the crack; bursting
 * up throws earth out of the hole. Upright, never turning. Reduced motion: the mound and the earth hold still.
 */
export const moleDesign = peeking({
  rimTop: 0.5,
  faceY: -0.02,
  faceScale: 1,
  hands: [0.48, 0.5, 1.3, 0.3],
});
