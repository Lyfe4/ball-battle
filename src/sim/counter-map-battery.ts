// Counter-map entries for the Battery, every pair of it with another ball (ADR 0056), measured at
// 500 seeds in ruleset 16.
import type { CounterEntry } from './counter-map.ts';

/**
 * The Battery stores part of every big strike, blast or burst and lets it out on its next bump, so
 * it beats the balls built on one big hit (the Storm, Bomber and Hex). Against everyone else it is a
 * fast, hard bumper: Thorns' spikes punish its bumps, and the Frost's and the Spider's slows take
 * away the speed it fights with.
 */
export const BATTERY_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'battery',
    y: 'brawler',
    intended: 'even',
  },
  {
    x: 'battery',
    y: 'speedster',
    intended: 'even',
  },
  {
    x: 'battery',
    y: 'vampire',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'battery',
    y: 'archer',
    intended: 'even',
  },
  {
    x: 'battery',
    y: 'storm',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'battery',
    y: 'frost',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'battery',
    y: 'thorns',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'battery',
    y: 'venom',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'battery',
    y: 'berserker',
    intended: 'even',
  },
  {
    x: 'battery',
    y: 'sniper',
    intended: 'even',
  },
  {
    x: 'battery',
    y: 'quake',
    intended: 'even',
  },
  {
    x: 'battery',
    y: 'ghost',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'battery',
    y: 'necromancer',
    intended: 'even',
  },
  {
    x: 'battery',
    y: 'chrono',
    intended: 'even',
  },
  {
    x: 'battery',
    y: 'titan',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'battery',
    y: 'inferno',
    intended: 'even',
  },
  {
    x: 'battery',
    y: 'boomerang',
    intended: 'even',
  },
  {
    x: 'battery',
    y: 'bomber',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'battery',
    y: 'spartan',
    intended: 'even',
  },
  {
    x: 'battery',
    y: 'bloom',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'battery',
    y: 'hex',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'battery',
    y: 'magnet',
    intended: 'even',
  },
  {
    x: 'battery',
    y: 'spider',
    intended: 'y',
    level: 'edge',
  },
];
