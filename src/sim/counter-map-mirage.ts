// Counter-map entries for the Mirage (ADR 0077): every pair of it with another ball, measured at
// 500 seeds in ruleset 23. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * Aimed attacks go for its shimmering copy: the Archer's arrows and the Boomerang's throws pop air
 * while the real Mirage bumps in. Nothing else is fooled: spikes, poison, tentacles, a curse and a
 * heal from bumps all find the real ball, and its heavy bump feeds the Thorns and the Vampire.
 */
export const MIRAGE_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'mirage',
    y: 'brawler',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'speedster',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'vampire',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'mirage',
    y: 'archer',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'mirage',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'frost',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'thorns',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'mirage',
    y: 'venom',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'mirage',
    y: 'berserker',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'sniper',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'quake',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'magnet',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'ghost',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'necromancer',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'chrono',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'titan',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'inferno',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'boomerang',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'mirage',
    y: 'bomber',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'spartan',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'mirage',
    y: 'bloom',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'mirage',
    y: 'hex',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'mirage',
    y: 'spider',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'battery',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'slime',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'balloon',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'banshee',
    intended: 'even',
  },
  {
    x: 'mirage',
    y: 'kraken',
    intended: 'y',
    level: 'edge',
  },
];
