// Where the Hydra's heads are, shared by its design and its court effects (hydra-effects.ts), which
// the first script draws: the design itself is in the looks' chunk (looks.ts).
import type { BallState } from '../../sim/types.ts';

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
