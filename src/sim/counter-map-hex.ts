// Counter-map entries for the Hex (ADR 0049): every pair of it with another ball. The map is in
// counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * The Hex's bump curses, and 3 s later the mark bursts for over a quarter of the cursed ball's full
 * health. A big ball takes a big burst, so it beats the sturdy balls (and the Inferno, whose light
 * bumps barely hurt back), and loses to the frail ones that take a small burst and heal or halve
 * it, and to the Ghost, which can't be cursed while phased.
 */
export const HEX_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'hex',
    y: 'brawler',
    intended: 'even',
  },
  {
    x: 'hex',
    y: 'speedster',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'hex',
    y: 'vampire',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'hex',
    y: 'archer',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'hex',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'hex',
    y: 'frost',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'hex',
    y: 'thorns',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'hex',
    y: 'venom',
    intended: 'even',
  },
  {
    x: 'hex',
    y: 'berserker',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'hex',
    y: 'sniper',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'hex',
    y: 'quake',
    intended: 'even',
  },
  {
    x: 'hex',
    y: 'magnet',
    intended: 'even',
  },
  {
    x: 'hex',
    y: 'ghost',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'hex',
    y: 'necromancer',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'hex',
    y: 'chrono',
    intended: 'even',
  },
  {
    x: 'hex',
    y: 'titan',
    intended: 'even',
  },
  {
    x: 'hex',
    y: 'inferno',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'hex',
    y: 'boomerang',
    intended: 'even',
  },
  {
    x: 'hex',
    y: 'bomber',
    intended: 'even',
  },
  {
    x: 'hex',
    y: 'spartan',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'hex',
    y: 'bloom',
    intended: 'even',
  },
  {
    x: 'hex',
    y: 'spider',
    intended: 'x',
    level: 'edge',
  },
];
