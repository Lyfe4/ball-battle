// The Banshee's wail as its state says, shared by its design and the wail's rings (wails.ts), which
// the first script draws: the design itself is in the looks' chunk (looks.ts).
import { FIRST_WAIL_TICK, nextWailTickOf, WAIL_EVERY_TICKS } from '../../sim/balls/banshee.ts';
import type { BallState } from '../../sim/types.ts';
import { theme } from '../theme.ts';

/** Where it is in its wail, read from its state on `tick`: each 0 to 1. */
export interface WailMoment {
  /** Drawing breath: 0 until theme.bansheeBreathTicks before the wail, rising to 1 at it. */
  readonly breath: number;
  /** The wail itself: 1 on the tick it wails, falling to 0 over theme.bansheeWailTicks. */
  readonly wail: number;
}

/** Its breath and wail on `tick`, from its next wail tick (no wail before its first). */
export function wailMoment(nextWailTick: number, tick: number): WailMoment {
  const until = nextWailTick - tick;
  const breath =
    until <= theme.bansheeBreathTicks ? 1 - Math.max(0, until) / theme.bansheeBreathTicks : 0;
  const since = tick - (nextWailTick - WAIL_EVERY_TICKS);
  const wailed = nextWailTick > FIRST_WAIL_TICK && since >= 0;
  const wail = wailed ? Math.max(0, 1 - since / theme.bansheeWailTicks) : 0;
  return { breath, wail };
}

/** A Banshee's moment, read from any ball (undefined for other balls). */
export function wailMomentOf(ball: BallState, tick: number): WailMoment | undefined {
  const next = nextWailTickOf(ball);
  return next === undefined ? undefined : wailMoment(next, tick);
}
