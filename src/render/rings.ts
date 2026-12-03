// The rings that sweep out from a ball after its hit has landed (the sim hits everything in reach at
// once): their radius on a tick, DOM-free, read by their drawing (wails.ts, ra-effects.ts) and by a
// knockout's lead (finish.ts), so the lead waits for exactly the ring that is drawn.
import { WAIL_RADIUS } from '../sim/balls/banshee.ts';
import { FLARE_REACH } from '../sim/balls/ra.ts';
import { theme } from './theme.ts';
import { clamp01 } from './curves.ts';

/**
 * The Banshee's wail ring `since` ticks after the wail, from its centre: out to WAIL_RADIUS over
 * the first share of the wail's time (at once with reduced motion), then held there as it fades.
 */
export function wailRingRadius(ballRadius: number, since: number, reducedMotion: boolean): number {
  const spent = clamp01(since / theme.bansheeWailTicks);
  const t = Math.min(1, spent / theme.bansheeSweepShare);
  const out = reducedMotion ? 1 : 1 - (1 - t) * (1 - t);
  return ballRadius + (WAIL_RADIUS - ballRadius) * out;
}

/**
 * Ra's flare ring `since` ticks after the flare, from its centre: out to FLARE_REACH past its edge
 * over raFlareTicks (at full reach at once with reduced motion).
 */
export function flareRingReach(ballRadius: number, since: number, still: boolean): number {
  const t = Math.min(1, (since + 1) / theme.raFlareTicks);
  return ballRadius + FLARE_REACH * (still ? 1 : 1 - (1 - t) * (1 - t) * (1 - t));
}
