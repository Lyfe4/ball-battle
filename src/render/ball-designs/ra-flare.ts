// Ra's flare as its state says, shared by its design and its court effects (ra-effects.ts), which
// the first script draws: the design itself is in the looks' chunk (looks.ts).
import { CHARGE_TICKS } from '../../sim/balls/ra.ts';
import type { BallState } from '../../sim/types.ts';
import { theme } from '../theme.ts';
import { clamp01 } from '../curves.ts';

/** Its rays, one more lit for every twelfth of the charge. */
export const RAYS = 12;

const num = (ball: BallState, key: string): number | undefined => {
  const value = ball.abilityState[key];
  return typeof value === 'number' ? value : undefined;
};

/** How full Ra's flare charge is on `tick`, 0 to 1. */
export function flareCharge(ball: BallState, tick: number): number {
  const from = num(ball, 'calmFrom');
  if (from === undefined || from < 0) return 0;
  return clamp01((tick - from) / CHARGE_TICKS);
}

/** Ticks since its last flare, or undefined if none is still showing. */
export function sinceFlare(ball: BallState, tick: number, lasting: number): number | undefined {
  const at = num(ball, 'flaredAt');
  if (at === undefined || at < 0) return undefined;
  const since = tick - at;
  return since >= 0 && since < lasting ? since : undefined;
}

/**
 * The charge a hit just cut short, fading out over the fizzle: how many rays were lit and how much
 * of them is left. Only a charge worth seeing (a sixth or more) fizzles.
 */
export function fizzleOf(ball: BallState, tick: number): { lit: number; left: number } | undefined {
  const at = num(ball, 'lostAt');
  const lost = num(ball, 'lost') ?? 0;
  if (at === undefined || at < 0 || lost < 1 / 6) return undefined;
  const since = tick - at;
  if (since < 0 || since >= theme.raFizzleTicks) return undefined;
  return { lit: Math.floor(lost * RAYS), left: 1 - since / theme.raFizzleTicks };
}
