// Counter-map entries for the Kraken (ADR 0075): every pair of it with another ball, measured at
// 500 seeds in ruleset 22. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * Its tentacles rise where its enemy is heading, hold it almost still and crush it, more for a
 * bigger ball. A held ball loses its ability: the Vampire can't bump to heal (an edge since its
 * Thirst, ADR 0077), the Spider's anchored
 * enemy never bounces into a web, and the grown Titan takes four tentacles. Standing still to
 * squeeze makes it a target for heavy aimed hits (the Storm, Sniper and Spartan), and the phased
 * Ghost slips the grab.
 */
export const KRAKEN_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'kraken',
    y: 'brawler',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'kraken',
    y: 'speedster',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'kraken',
    y: 'vampire',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'kraken',
    y: 'archer',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'kraken',
    y: 'storm',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'kraken',
    y: 'frost',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'kraken',
    y: 'thorns',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'kraken',
    y: 'venom',
    intended: 'even',
  },
  {
    x: 'kraken',
    y: 'berserker',
    intended: 'even',
  },
  {
    x: 'kraken',
    y: 'sniper',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'kraken',
    y: 'quake',
    intended: 'even',
  },
  {
    x: 'kraken',
    y: 'magnet',
    intended: 'even',
  },
  {
    x: 'kraken',
    y: 'ghost',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'kraken',
    y: 'necromancer',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'kraken',
    y: 'chrono',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'kraken',
    y: 'titan',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'kraken',
    y: 'inferno',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'kraken',
    y: 'boomerang',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'kraken',
    y: 'bomber',
    intended: 'even',
  },
  {
    x: 'kraken',
    y: 'spartan',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'kraken',
    y: 'bloom',
    intended: 'even',
  },
  {
    x: 'kraken',
    y: 'hex',
    intended: 'even',
  },
  {
    x: 'kraken',
    y: 'spider',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'kraken',
    y: 'battery',
    intended: 'even',
  },
  {
    x: 'kraken',
    y: 'slime',
    intended: 'even',
  },
];
