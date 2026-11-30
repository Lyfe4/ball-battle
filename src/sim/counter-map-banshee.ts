// Counter-map entries for the Banshee (ADR 0075): every pair of it with another ball, measured at
// 500 seeds in ruleset 22. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * Its wail hits all around it and nothing blocks it. So it beats the balls whose defence is not
 * being touched (the phased Ghost); it edges the frail Vampire, which heals only from bumps (since
 * ruleset 23 each wail sends it in fast, ADR 0077); and loses to the Chrono, which rewinds one big
 * hit, to shooters outside its ring and to the grown Titan.
 */
export const BANSHEE_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'banshee',
    y: 'brawler',
    intended: 'even',
  },
  {
    x: 'banshee',
    y: 'speedster',
    intended: 'even',
  },
  {
    x: 'banshee',
    y: 'vampire',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'banshee',
    y: 'archer',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'banshee',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'banshee',
    y: 'frost',
    intended: 'even',
  },
  {
    x: 'banshee',
    y: 'thorns',
    intended: 'even',
  },
  {
    x: 'banshee',
    y: 'venom',
    intended: 'even',
  },
  {
    x: 'banshee',
    y: 'berserker',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'banshee',
    y: 'sniper',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'banshee',
    y: 'quake',
    intended: 'even',
  },
  {
    x: 'banshee',
    y: 'magnet',
    intended: 'even',
  },
  {
    x: 'banshee',
    y: 'ghost',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'banshee',
    y: 'necromancer',
    intended: 'even',
  },
  {
    x: 'banshee',
    y: 'chrono',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'banshee',
    y: 'titan',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'banshee',
    y: 'inferno',
    intended: 'even',
  },
  {
    x: 'banshee',
    y: 'boomerang',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'banshee',
    y: 'bomber',
    intended: 'even',
  },
  {
    x: 'banshee',
    y: 'spartan',
    intended: 'even',
  },
  {
    x: 'banshee',
    y: 'bloom',
    intended: 'even',
  },
  {
    x: 'banshee',
    y: 'hex',
    intended: 'even',
  },
  {
    x: 'banshee',
    y: 'spider',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'banshee',
    y: 'battery',
    intended: 'even',
  },
  {
    x: 'banshee',
    y: 'slime',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'banshee',
    y: 'kraken',
    intended: 'even',
  },
];
