// Counter-map entries for the Jouster (ADR 0077): every pair of it with another ball, measured at
// 500 seeds in ruleset 23. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * Its lance lands triple head-on and barely scratches at a glance. A still or frail target takes
 * the whole lance (the anchored Kraken, the Vampire, the Bloom between regrowths); spikes throw it
 * back, and the Slime's small halves and the wall-bouncing Quake turn its charges into glances.
 */
export const JOUSTER_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'jouster',
    y: 'brawler',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'jouster',
    y: 'speedster',
    intended: 'even',
  },
  {
    x: 'jouster',
    y: 'vampire',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'jouster',
    y: 'archer',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'jouster',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'jouster',
    y: 'frost',
    intended: 'even',
  },
  {
    x: 'jouster',
    y: 'thorns',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'jouster',
    y: 'venom',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'jouster',
    y: 'berserker',
    intended: 'even',
  },
  {
    x: 'jouster',
    y: 'sniper',
    intended: 'even',
  },
  {
    x: 'jouster',
    y: 'quake',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'jouster',
    y: 'magnet',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'jouster',
    y: 'ghost',
    intended: 'even',
  },
  {
    x: 'jouster',
    y: 'necromancer',
    intended: 'even',
  },
  {
    x: 'jouster',
    y: 'chrono',
    intended: 'even',
  },
  {
    x: 'jouster',
    y: 'titan',
    intended: 'even',
  },
  {
    x: 'jouster',
    y: 'inferno',
    intended: 'even',
  },
  {
    x: 'jouster',
    y: 'boomerang',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'jouster',
    y: 'bomber',
    intended: 'even',
  },
  {
    x: 'jouster',
    y: 'spartan',
    intended: 'even',
  },
  {
    x: 'jouster',
    y: 'bloom',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'jouster',
    y: 'hex',
    intended: 'even',
  },
  {
    x: 'jouster',
    y: 'spider',
    intended: 'even',
  },
  {
    x: 'jouster',
    y: 'battery',
    intended: 'even',
  },
  {
    x: 'jouster',
    y: 'slime',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'jouster',
    y: 'balloon',
    intended: 'even',
  },
  {
    x: 'jouster',
    y: 'banshee',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'jouster',
    y: 'kraken',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'jouster',
    y: 'mirage',
    intended: 'even',
  },
];
