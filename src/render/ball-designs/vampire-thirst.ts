// The Vampire's Thirst as it shows, shared by its design and its streak (trails.ts), which the
// first script draws: the design itself is in the looks' chunk (looks.ts).
import { theme } from '../theme.ts';
import { clamp01 } from '../curves.ts';

/** How strongly its Thirst shows on `tick` (ADR 0077): 1 while thirsty, easing out at the end. */
export function thirstShown(until: number, tick: number): number {
  if (until <= 0) return 0;
  return clamp01((until - tick) / theme.thirstSettleTicks);
}
