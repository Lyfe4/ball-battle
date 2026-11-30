// Counter-map entries for the Spartan (ADR 0047), the Guardian's replacement: every pair of the
// Spartan with another ball. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * The Spartan plants its shield (every hit does half while it is up, and it slows down), then throws
 * one heavy spear and fights in the open. Half of a hit is half whoever deals it, so the shield
 * decides few pairs on its own: it beats the ball that lives on its own bumps, and loses to the
 * strike it is too slow to leave and the rewind that undoes its spear.
 */
export const SPARTAN_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'spartan',
    y: 'brawler',
    intended: 'even',
  },
  {
    x: 'spartan',
    y: 'speedster',
    intended: 'even',
  },
  {
    x: 'spartan',
    y: 'vampire',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'spartan',
    y: 'archer',
    intended: 'even',
  },
  {
    x: 'spartan',
    y: 'storm',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'spartan',
    y: 'frost',
    intended: 'even',
  },
  {
    x: 'spartan',
    y: 'thorns',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'spartan',
    y: 'venom',
    intended: 'even',
  },
  {
    x: 'spartan',
    y: 'berserker',
    intended: 'even',
  },
  {
    x: 'spartan',
    y: 'sniper',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'spartan',
    y: 'quake',
    intended: 'even',
  },
  {
    x: 'spartan',
    y: 'magnet',
    intended: 'even',
  },
  {
    x: 'spartan',
    y: 'necromancer',
    intended: 'even',
  },
  {
    x: 'spartan',
    y: 'chrono',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'spartan',
    y: 'titan',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'spartan',
    y: 'inferno',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'spartan',
    y: 'boomerang',
    intended: 'even',
  },
  {
    x: 'spartan',
    y: 'bomber',
    intended: 'even',
  },
  {
    x: 'spartan',
    y: 'bloom',
    intended: 'even',
  },
];
