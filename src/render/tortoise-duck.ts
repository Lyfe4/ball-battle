// The Tortoise's duck into its shell when the shell cuts a hit (ADR 0091): its own clock, apart
// from the shared glance ring, so the duck can hold. Pure; effects.ts keeps one start per ball.
import { theme } from './theme.ts';

/** The whole duck: snap in, hold, pop back out (the --motion-drain token). */
export const DUCK_MS = theme.tortoiseTuckMs + theme.tortoiseHoldMs + theme.tortoisePopMs;
/** Where the hold starts, as a share of the duck: the parts are in and the flash is over. */
export const HOLD_FROM = Math.max(theme.tortoiseTuckMs, theme.tortoiseFlashMs) / DUCK_MS;

/** How far through its duck a ball that started one at `startMs` is: 0 to 1, or undefined. */
export function duckProgress(startMs: number | undefined, nowMs: number): number | undefined {
  if (startMs === undefined) return undefined;
  const t = (nowMs - startMs) / DUCK_MS;
  return t < 0 || t >= 1 ? undefined : t;
}

/**
 * When a duck starts, given a hit at `nowMs` and the start of any duck under way. A new duck starts
 * now; a hit while it is still snapping in and flashing changes nothing; a later one, while it is
 * holding or popping out, puts it back to the start of its hold: it stays tucked, with no second
 * flash, so a stream of small hits holds it in rather than flickering it.
 */
export function duckStartOnHit(previousStartMs: number | undefined, nowMs: number): number {
  const t = duckProgress(previousStartMs, nowMs);
  if (previousStartMs === undefined || t === undefined) return nowMs;
  if (t <= HOLD_FROM) return previousStartMs;
  return nowMs - HOLD_FROM * DUCK_MS;
}

/** Ease out with no overshoot (as --ease-out does). */
const easeOut = (x: number): number => 1 - (1 - x) * (1 - x) * (1 - x);

/** The duck at progress `t` (undefined: none), as what the look draws. */
export interface DuckPose {
  /** How far the head and feet are out, 0 (in) to 1 (out). */
  readonly peek: number;
  /** The shell's flash of its own tint and its bright rim, 0 to 1. */
  readonly flash: number;
}

/**
 * The pose at progress `t`: the parts snap in over the tuck, stay in through the hold, then pop back
 * out; the tint and rim flash at the hit and fade over --motion-quick. Under reduced motion nothing
 * moves: the parts stay in and the rim shows, steady, for the whole duck.
 */
export function duckPose(t: number | undefined, still: boolean): DuckPose {
  if (t === undefined) return { peek: 1, flash: 0 };
  if (still) return { peek: 0, flash: 1 };
  const ms = t * DUCK_MS;
  const flash = Math.max(0, 1 - ms / theme.tortoiseFlashMs);
  if (ms < theme.tortoiseTuckMs) return { peek: 1 - ms / theme.tortoiseTuckMs, flash };
  const popFrom = theme.tortoiseTuckMs + theme.tortoiseHoldMs;
  if (ms < popFrom) return { peek: 0, flash };
  return { peek: easeOut((ms - popFrom) / theme.tortoisePopMs), flash };
}
