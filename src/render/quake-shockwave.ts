// The Quake's shockwave (ADR 0100 addendum, Quake B): its charge, rings gathering to the centre,
// and its strike, the ground heaving outward. Reads the zone and the strike only (rule 4).
import type { ZoneState } from '../sim/types.ts';
import type { Strike } from './effects.ts';
import { theme } from './theme.ts';
import { heaveReachOf, quakeRingAlpha, quakeRingsOf } from './zone-geometry.ts';

const TAU = Math.PI * 2;
const RING_WIDTH = 7;
const CREST_WIDTH = 10;
const BAND_WIDTH = 56;
const BAND_ALPHA = 0.55;

/** The charge's rings over the zone's faint area (its outline is drawn with every zone's). */
export function drawQuakeCharge(
  ctx: CanvasRenderingContext2D,
  zone: ZoneState,
  progress: number,
  still: boolean,
): void {
  const { x, y } = zone.position;
  const half = RING_WIDTH / 2;
  ctx.strokeStyle = theme.quakeStone;
  ctx.lineWidth = RING_WIDTH;
  ctx.globalAlpha = quakeRingAlpha(progress);
  ctx.beginPath();
  for (const share of quakeRingsOf(progress, still)) {
    const radius = zone.radius * share - half;
    if (radius < half) continue;
    ctx.moveTo(x + radius, y);
    ctx.arc(x, y, radius, 0, TAU);
  }
  ctx.stroke();
}

/**
 * The strike: a band of dust whose bright crest sweeps out to the zone's edge, fading; never past
 * the zone's circle. With reduced motion it sits at the edge and fades.
 */
export function drawHeave(ctx: CanvasRenderingContext2D, strike: Strike, still: boolean): void {
  const { position, radius, strength } = strike;
  const { x, y } = position;
  const outer = radius * heaveReachOf(strength, still);
  // The band as one wide stroke inside the crest: no larger than the circle it has swept.
  const band = Math.min(BAND_WIDTH, outer);
  ctx.save();
  ctx.globalAlpha = strength * BAND_ALPHA;
  ctx.strokeStyle = theme.quakeDust;
  ctx.lineWidth = band;
  ctx.beginPath();
  ctx.arc(x, y, outer - band / 2, 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = strength;
  ctx.strokeStyle = theme.quakeStone;
  ctx.lineWidth = CREST_WIDTH;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, outer - CREST_WIDTH / 2), 0, TAU);
  ctx.stroke();
  ctx.restore();
}
