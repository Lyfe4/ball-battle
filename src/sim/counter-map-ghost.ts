// Counter-map entries for the reworked Ghost (ADR 0049): every pair of it with another ball. The map is in
// counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * The reworked Ghost phases for just over a second in every four, and then nothing touches it: balls,
 * shots, skulls and bombs pass through, and no hit lands. Passing through a ball deals its spectral
 * hit. Over a quarter of every kind of hit misses alike, so it beats only the balls whose damage comes as
 * a steady drip after the touch (Venom's poison, the Hex's curse), and loses to the Bloom, which
 * regrows between its spread-out hits.
 */
export const GHOST_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'ghost',
    y: 'brawler',
    intended: 'even',
  },
  {
    x: 'ghost',
    y: 'speedster',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'ghost',
    y: 'vampire',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'archer',
    y: 'ghost',
    intended: 'even',
  },
  {
    x: 'storm',
    y: 'ghost',
    intended: 'even',
  },
  {
    x: 'ghost',
    y: 'frost',
    intended: 'even',
  },
  {
    x: 'ghost',
    y: 'thorns',
    intended: 'even',
  },
  {
    x: 'ghost',
    y: 'venom',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'ghost',
    y: 'berserker',
    intended: 'even',
  },
  {
    x: 'sniper',
    y: 'ghost',
    intended: 'even',
  },
  {
    x: 'quake',
    y: 'ghost',
    intended: 'even',
  },
  {
    x: 'ghost',
    y: 'magnet',
    intended: 'even',
  },
  {
    x: 'ghost',
    y: 'necromancer',
    intended: 'even',
  },
  {
    x: 'chrono',
    y: 'ghost',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'ghost',
    y: 'titan',
    intended: 'even',
  },
  {
    x: 'ghost',
    y: 'inferno',
    intended: 'even',
  },
  {
    x: 'boomerang',
    y: 'ghost',
    intended: 'even',
  },
  {
    x: 'ghost',
    y: 'bomber',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'spartan',
    y: 'ghost',
    intended: 'even',
  },
  {
    x: 'ghost',
    y: 'bloom',
    intended: 'y',
    level: 'strong',
  },
];
