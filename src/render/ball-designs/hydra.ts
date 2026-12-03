import type { BallState } from '../../sim/types.ts';
import { theme } from '../theme.ts';
import { drawCollar, drawNeck } from './hydra-necks.ts';
import type { BallDesign, Painter } from './types.ts';
import { TAU } from '../circle.ts';

/** Heads it shows: the one it starts with and every one grown (up to five). */
export function headsOf(ball: BallState): number {
  const grown = ball.abilityState['grown'];
  return 1 + (typeof grown === 'number' ? grown : 0);
}

/** Ticks since its newest head grew, or undefined if none is growing in now. */
export function sinceGrew(ball: BallState, tick: number, lasting: number): number | undefined {
  const at = ball.abilityState['grewAt'];
  if (typeof at !== 'number' || at < 0) return undefined;
  const since = tick - at;
  return since >= 0 && since < lasting ? since : undefined;
}

/**
 * A portrait (like the Kraken's and the Hunter's): only necks and heads, rising from below the
 * ball's bottom edge. Where each head's joint sits for a count of heads (fractions of r, from the
 * ball's centre), in growing order, so each crown keeps the heads of the one before (they fan out
 * and shrink as a new one comes in, last in the list): one big head in profile filling the ball,
 * up to five in a crown that fills it.
 */
export const CROWNS: readonly (readonly (readonly [number, number])[])[] = [
  [[-0.16, 0.04]],
  [
    [0.3, 0.0],
    [-0.3, 0.0],
  ],
  [
    [0.42, 0.14],
    [-0.42, 0.14],
    [0.02, -0.28],
  ],
  [
    [0.48, 0.2],
    [-0.48, 0.2],
    [0.2, -0.3],
    [-0.2, -0.3],
  ],
  [
    [0.55, 0.27],
    [-0.55, 0.27],
    [0.32, -0.18],
    [-0.32, -0.18],
    [0.0, -0.44],
  ],
];
/** Each crown's head size: one head fills the ball; they shrink as more come in. */
const SIZES = [2.2, 1.85, 1.55, 1.36, 1.2];
/** Each neck's sideways swing, in growing order, so no two curve alike. */
const BENDS = [0.13, -0.11, 0.15, -0.13, 0.09];
/** Where the necks come up from, below the ball's bottom edge. */
const BELOW = 1.1;

/** How a new head grows in at `g` (0 to 1): its neck overshoots a little and settles; it pops. */
export function growIn(g: number): { reach: number; size: number } {
  if (g >= 1) return { reach: 1, size: 1 };
  const reach = g < 0.65 ? (g / 0.65) * 1.12 : 1.12 - 0.12 * ((g - 0.65) / 0.35);
  const size = g < 0.65 ? 0.45 + (g / 0.65) * 0.7 : 1.15 - 0.15 * ((g - 0.65) / 0.35);
  return { reach, size };
}

/** Where head `i` of `count` is (fractions of r) once grown, with its sway at `tick`. */
export function headAt(count: number, i: number, tick: number, still: boolean): [number, number] {
  const crown = CROWNS[Math.min(count, 5) - 1] ?? [];
  const [x, y] = crown[i] ?? [0, 0];
  if (still) return [x, y];
  return [x + 0.015 * Math.sin(tick * 0.07 + i * 2.1), y + 0.02 * Math.sin(tick * 0.09 + i * 1.7)];
}

/**
 * One dragon head side-on, facing `facing` (1 right, -1 left): a horned skull, an open jaw with a
 * fang above and below, a slit gold eye under a dark brow, a pale throat. Drawn round the joint
 * where its neck meets it; `jaw` opens the mouth wider (a snap as it grows in).
 */
function drawHead(
  p: Painter,
  r: number,
  facing: number,
  size: number,
  tilt: number,
  jaw: number,
  accent: string,
): void {
  p.save();
  p.rotate(tilt);
  p.scale(size * facing, size);
  p.lineJoin = 'round';
  // Two small horns swept back off the skull.
  p.beginPath();
  p.moveTo(-0.04 * r, -0.1 * r);
  p.lineTo(-0.22 * r, -0.24 * r);
  p.lineTo(-0.1 * r, -0.07 * r);
  p.moveTo(0.04 * r, -0.13 * r);
  p.lineTo(-0.08 * r, -0.29 * r);
  p.lineTo(0.0, -0.11 * r);
  p.fillStyle = theme.hydraHorn;
  p.fill();
  p.strokeStyle = accent;
  p.lineWidth = 0.025 * r;
  p.stroke();
  // The mouth's inside, the skull with its upper jaw, then the lower jaw.
  const drop = 0.1 + 0.06 * jaw;
  p.beginPath();
  p.moveTo(0.1 * r, 0.0);
  p.lineTo(0.36 * r, -0.03 * r);
  p.lineTo(0.31 * r, drop * r);
  p.closePath();
  p.fillStyle = theme.hydraMouth;
  p.fill();
  p.beginPath();
  p.moveTo(-0.13 * r, 0.06 * r);
  p.quadraticCurveTo(-0.16 * r, -0.08 * r, 0.02 * r, -0.14 * r);
  p.quadraticCurveTo(0.2 * r, -0.15 * r, 0.38 * r, -0.06 * r);
  p.lineTo(0.37 * r, -0.01 * r);
  p.lineTo(0.1 * r, 0.01 * r);
  p.lineTo(0.0, 0.1 * r);
  p.closePath();
  p.fillStyle = theme.hydraHead;
  p.fill();
  p.lineWidth = 0.035 * r;
  p.stroke();
  p.beginPath();
  p.moveTo(0.06 * r, 0.04 * r);
  p.lineTo(0.32 * r, (drop + 0.01) * r);
  p.quadraticCurveTo(0.2 * r, (drop + 0.07) * r, 0.02 * r, 0.12 * r);
  p.closePath();
  p.fillStyle = theme.hydraThroat;
  p.fill();
  p.stroke();
  // Fangs: one down from the upper jaw, one up from the lower.
  p.fillStyle = theme.highlight;
  p.beginPath();
  p.moveTo(0.27 * r, -0.015 * r);
  p.lineTo(0.285 * r, 0.06 * r);
  p.lineTo(0.31 * r, -0.02 * r);
  p.moveTo(0.21 * r, (drop - 0.005) * r);
  p.lineTo(0.225 * r, (drop - 0.075) * r);
  p.lineTo(0.245 * r, drop * r);
  p.fill();
  // The eye: gold, a black slit, under a dark brow.
  p.fillStyle = theme.hydraEye;
  p.beginPath();
  p.moveTo(0.02 * r, -0.07 * r);
  p.quadraticCurveTo(0.09 * r, -0.13 * r, 0.16 * r, -0.08 * r);
  p.quadraticCurveTo(0.09 * r, -0.03 * r, 0.02 * r, -0.07 * r);
  p.fill();
  p.fillStyle = accent;
  p.beginPath();
  p.moveTo(0.095 * r, -0.115 * r);
  p.lineTo(0.105 * r, -0.075 * r);
  p.lineTo(0.09 * r, -0.04 * r);
  p.lineTo(0.08 * r, -0.075 * r);
  p.closePath();
  p.fill();
  p.lineWidth = 0.03 * r;
  p.beginPath();
  p.moveTo(-0.01 * r, -0.1 * r);
  p.lineTo(0.17 * r, -0.12 * r);
  p.stroke();
  p.restore();
}

/** Scales over the whole body: overlapping rows of arcs, like a serpent's hide. */
function drawScales(p: Painter, r: number, simple: boolean): void {
  const step = simple ? 0.26 : 0.17;
  p.save();
  p.beginPath();
  p.arc(0, 0, r, 0, TAU);
  p.clip();
  p.strokeStyle = theme.hydraScale;
  p.lineWidth = (simple ? 0.05 : 0.035) * r;
  p.beginPath();
  let row = 0;
  for (let y = -1; y <= 1.1; y += step * 0.6) {
    const offset = row % 2 === 0 ? 0 : step / 2;
    for (let x = -1.1 + offset; x <= 1.1; x += step) {
      p.moveTo((x - step / 2) * r, y * r);
      p.quadraticCurveTo(x * r, (y + step * 0.75) * r, (x + step / 2) * r, y * r);
    }
    row += 1;
  }
  p.stroke();
  p.restore();
}

const ease = (t: number): number => 1 - (1 - t) * (1 - t);

/**
 * The Hydra, as a portrait: a dark teal-emerald field of scales, and only its necks and heads,
 * rising from below the ball's bottom edge as if its body were out of frame. One big head in
 * profile fills the ball; every big hit it takes fans a new head in (the others spread out and
 * shrink to make room) until five form a crown that fills it. The heads sway a little; a new head
 * bursts out, its neck overshooting and settling, its jaws snapping wide (the slash and flying
 * scales are on the court: hydra-effects.ts). Reduced motion: no sway, no fanning; a new head is
 * simply there. Upright, never turning.
 */
export const hydraDesign: BallDesign = {
  facing: 'none',
  draw(p, { ball, radius: r, accent, tick, simple, still }) {
    const reduced = still === true;
    drawScales(p, r, simple);
    const count = Math.min(5, headsOf(ball));
    const since = reduced ? undefined : sinceGrew(ball, tick, theme.hydraGrowTicks);
    const growth = since === undefined || count < 2 ? 1 : (since + 1) / theme.hydraGrowTicks;
    const fan = ease(growth);
    const before = CROWNS[count - 2];
    const heads = Array.from({ length: count }, (_, i) => {
      const [tx, ty] = headAt(count, i, tick, reduced);
      const newest = i === count - 1 && growth < 1;
      // The older heads fan from where they were to their place in the new crown.
      const from = before?.[i];
      const [fx, fy] = from !== undefined && growth < 1 ? from : [tx, ty];
      const x = newest ? tx : fx + (tx - fx) * fan;
      const y = newest ? ty : fy + (ty - fy) * fan;
      const grow = newest ? growIn(growth) : { reach: 1, size: 1 };
      const sizeNow =
        (SIZES[count - 1] ?? 1) +
        ((SIZES[count - 2] ?? 1) - (SIZES[count - 1] ?? 1)) * (growth < 1 && !newest ? 1 - fan : 0);
      const baseX = x * 0.3;
      return {
        x: baseX + (x - baseX) * grow.reach,
        y: BELOW + (y - BELOW) * grow.reach,
        baseX,
        size: sizeNow * grow.size * (simple ? 1.08 : 1),
        facing: count === 1 || tx >= -0.01 ? 1 : -1,
        jaw: newest ? 1 - growth : 0,
      };
    });
    p.save();
    p.beginPath();
    p.arc(0, 0, r, 0, TAU);
    p.clip();
    // Back to front: in a crown the higher heads are further back, their necks darker and behind.
    const order = heads
      .map((head, i) => ({ head, i, back: count >= 3 && head.y < 0 }))
      .sort((a, b) => Number(b.back) - Number(a.back));
    for (const { head, i, back } of order) {
      // The neck comes up under the back of the jaw, as wide there as the jaw, so the two flow.
      const joint: [number, number] = [
        head.x - 0.04 * head.facing * head.size,
        head.y + 0.06 * head.size,
      ];
      const lean = (i % 2 === 0 ? -1 : 1) * 0.03;
      drawNeck(
        p,
        r,
        {
          base: [head.baseX + lean, BELOW],
          joint,
          width: 0.18 * head.size * (simple ? 1.12 : 1),
          bend: (BENDS[i] ?? 0.1) * head.facing,
          facing: head.facing,
          back,
        },
        accent,
        simple,
      );
      drawCollar(p, r, joint, head.size, head.facing, accent);
      p.save();
      p.translate(head.x * r, head.y * r);
      const sway = reduced ? 0 : 0.06 * Math.sin(tick * 0.08 + head.x * 5);
      drawHead(p, r, head.facing, head.size, sway - 0.1 * head.facing, head.jaw, accent);
      p.restore();
    }
    p.restore();
  },
};
