// Where a burning patch's flames stand (ADR 0100 addendum "the Inferno, layered"), apart from the
// drawing (fire-patches.ts) so tests can check the fire stays inside the zone without a canvas.
import type { WorldState } from '../sim/types.ts';
import { TAU } from './circle.ts';
import { flicker } from './fire-shapes.ts';
import { theme } from './theme.ts';
import { burnLook, idNumber } from './zone-geometry.ts';

type Zone = WorldState['zones'][number];

/** This many flames stand in a ring, their bases this share of the radius out. */
export const RING_FLAMES = 9;
const RING_AT = 0.7;

/** A flame's base centre, its half-width, its height and its tip's lean, in world units. */
export interface Tongue {
  readonly x: number;
  readonly y: number;
  readonly base: number;
  readonly height: number;
  readonly lean: number;
}

/**
 * Where a burning patch's flames stand on `tick`: a ring just inside its edge, back ones first
 * (drawn behind), taller just after a burn, lower as it burns out, flickering (held at their middle
 * with `still`), each tip kept inside the zone's circle.
 */
export function tonguesOf(zone: Zone, tick: number, still: boolean): Tongue[] {
  const { life, glow } = burnLook(zone, tick, theme.burnPulseTicks);
  const { x, y } = zone.position;
  const r = zone.radius;
  const seed = idNumber(zone.id);
  const tall = r * theme.fireTongueHeight * (0.45 + 0.55 * life) * (1 + 0.25 * glow);
  const base = r * theme.fireTongueBase;
  return Array.from({ length: RING_FLAMES }, (_, k) => {
    const angle = (k / RING_FLAMES) * TAU + seed * 0.2;
    const bx = x + Math.cos(angle) * r * RING_AT;
    const by = y + Math.sin(angle) * r * RING_AT;
    const flick = still ? 0.5 : flicker(tick, 6 + (k % 3), seed + k * 4);
    const lean = (flick - 0.5) * r * 0.06;
    // Never past the circle: the tip, leaning, stays inside the zone it shows.
    const tx = Math.abs(bx + lean - x);
    const room = by - (y - Math.sqrt(Math.max(0, r * r - tx * tx)) * 0.94);
    return { x: bx, y: by, base, lean, height: Math.min(tall * (0.75 + 0.35 * flick), room) };
  }).sort((a, b) => a.y - b.y);
}
