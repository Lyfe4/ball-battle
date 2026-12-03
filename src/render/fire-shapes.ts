// The Inferno's flame, one shape for its ball and its patches (ADR 0100 addendum "the Inferno,
// layered"): drawn on a Painter (a canvas context satisfies it), so the ball's design and the
// court share it.
import type { Painter } from './ball-designs/types.ts';
import { TAU } from './circle.ts';

/**
 * A flame standing on a round base at the origin: half-width `w`, its tip `h` up and `lean` across.
 * It reaches at most about 1.1 w either side and 0.95 w below its base (fire-tongues.ts keeps
 * those inside a patch).
 */
export function flame(p: Painter, w: number, h: number, lean: number): void {
  p.beginPath();
  p.moveTo(lean, -h);
  p.quadraticCurveTo(w * 1.25 + lean * 0.3, -h * 0.42, w, -w * 0.2);
  p.quadraticCurveTo(w * 0.9, w * 0.9, 0, w * 0.95);
  p.quadraticCurveTo(-w * 0.9, w * 0.9, -w, -w * 0.2);
  p.quadraticCurveTo(-w * 1.25 + lean * 0.3, -h * 0.42, lean, -h);
  p.closePath();
  p.fill();
}

/** A flame's flicker on `tick`: 0 to 1 and back over `period` ticks, from `phase`. */
export const flicker = (tick: number, period: number, phase: number): number =>
  0.5 + 0.5 * Math.sin(((tick + phase) / period) * TAU);
