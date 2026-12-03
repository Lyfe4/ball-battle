// Where a burning patch's flame tongues stand (ADR 0100 addendum), apart from the drawing
// (fire-patches.ts) so tests can check the fire stays inside the zone without a canvas.
import type { WorldState } from '../sim/types.ts';
import { theme } from './theme.ts';
import { burnLook, idNumber } from './zone-geometry.ts';

type Zone = WorldState['zones'][number];

/** Where each tongue stands, as fractions of the patch's radius, and its share of the height. */
const TONGUES = [
  { x: 0, y: 0.18, height: 1 },
  { x: -0.42, y: 0.28, height: 0.7 },
  { x: 0.42, y: 0.3, height: 0.75 },
  { x: -0.2, y: -0.22, height: 0.6 },
  { x: 0.24, y: -0.18, height: 0.62 },
] as const;

/** A tongue's base centre, its base's radius and its height, in world units. */
export interface Tongue {
  readonly x: number;
  readonly y: number;
  readonly base: number;
  readonly height: number;
}

/**
 * Where a burning patch's tongues stand on `tick`: taller just after a burn, lower as it burns out,
 * flickering in steps of the tick (held with `still`), each tip kept inside the zone's circle.
 */
export function tonguesOf(zone: Zone, tick: number, still: boolean): Tongue[] {
  const { life, glow } = burnLook(zone, tick, theme.burnPulseTicks);
  const { x, y } = zone.position;
  const r = zone.radius;
  const seed = idNumber(zone.id);
  const tall = r * theme.fireTongueHeight * (0.45 + 0.55 * life) * (1 + 0.25 * glow);
  const base = r * theme.fireTongueBase;
  return TONGUES.map((spot, index) => {
    const flick = still ? 0.5 : ((Math.floor(tick / 3) + index * 2 + seed) % 4) / 3;
    const bx = x + spot.x * r;
    const by = y + spot.y * r;
    // Never past the circle: the tip stays inside the zone it shows.
    const room = by - (y - Math.sqrt(Math.max(0, r * r - (bx - x) * (bx - x))) * 0.94);
    return { x: bx, y: by, base, height: Math.min(tall * spot.height * (0.8 + 0.3 * flick), room) };
  });
}
