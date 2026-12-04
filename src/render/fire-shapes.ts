// The Inferno's flame, one shape for its ball and its patches (ADR 0100 addendum "the Inferno,
// layered"): drawn on a Painter (a canvas context satisfies it), so the ball's design and the
// court share it.
import type { Painter } from './ball-designs/types.ts';
import { TAU } from './circle.ts';

/**
 * A flame standing on a round base at the origin (or at `x`, `y`): half-width `w`, its tip `h` up
 * and `lean` across. It reaches at most about 1.1 w either side and 0.95 w below its base
 * (fire-tongues.ts keeps those inside a patch). The patches draw dozens a frame at their own
 * places, so they pass the place rather than move the canvas for each (no save, translate, restore).
 */
export function flame(p: Painter, w: number, h: number, lean: number, x = 0, y = 0): void {
  p.beginPath();
  p.moveTo(x + lean, y - h);
  p.quadraticCurveTo(x + w * 1.25 + lean * 0.3, y - h * 0.42, x + w, y - w * 0.2);
  p.quadraticCurveTo(x + w * 0.9, y + w * 0.9, x, y + w * 0.95);
  p.quadraticCurveTo(x - w * 0.9, y + w * 0.9, x - w, y - w * 0.2);
  p.quadraticCurveTo(x - w * 1.25 + lean * 0.3, y - h * 0.42, x + lean, y - h);
  p.closePath();
  p.fill();
}

/** A flame's flicker on `tick`: 0 to 1 and back over `period` ticks, from `phase`. */
export const flicker = (tick: number, period: number, phase: number): number =>
  0.5 + 0.5 * Math.sin(((tick + phase) / period) * TAU);
