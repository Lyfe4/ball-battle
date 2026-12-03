// Counter-map entries for the Spartan (ADR 0047), the Guardian's replacement: every pair of the
// Spartan with another ball. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * The Spartan plants its shield (every hit does half while it is up, and it slows down), then throws
 * one heavy spear and fights in the open. Half of a hit is half whoever deals it, so the shield
 * decides few pairs on its own: it beats the ball that lives on its own bumps, and loses to the
 * strike it is too slow to leave and the rewind that undoes its spear.
 */
export const SPARTAN_ENTRIES: readonly CounterEntry[] = [
  pair('spartan', 'brawler', 'even'),
  pair('spartan', 'speedster', 'even'),
  pair('spartan', 'vampire', 'x', 'strong'),
  pair('spartan', 'archer', 'even'),
  pair('spartan', 'storm', 'y', 'strong'),
  pair('spartan', 'frost', 'even'),
  pair('spartan', 'thorns', 'x', 'edge'),
  pair('spartan', 'venom', 'even'),
  pair('spartan', 'berserker', 'even'),
  pair('spartan', 'sniper', 'y', 'edge'),
  pair('spartan', 'quake', 'even'),
  pair('spartan', 'magnet', 'even'),
  pair('spartan', 'necromancer', 'even'),
  pair('spartan', 'chrono', 'y', 'strong'),
  pair('spartan', 'titan', 'x', 'edge'),
  pair('spartan', 'inferno', 'x', 'edge'),
  pair('spartan', 'boomerang', 'even'),
  pair('spartan', 'bomber', 'even'),
  pair('spartan', 'bloom', 'even'),
];
