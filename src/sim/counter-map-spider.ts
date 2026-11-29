// Counter-map entries for the Spider (ADR 0049): every pair of it with another ball. The map is in
// counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * The Spider webs every wall it bounces off; a ball that bounces off a web is slowed and nipped.
 * The slow is the decider, so it beats the balls whose ability feeds on speed or walls, and the
 * Slime, whose two halves both bounce into webs. A web that catches is used up (ADR 0060), so a
 * ball that keeps coming back to one wall (the Chrono) is even. It loses to the balls a slow costs nothing
 * (the Archer's arrows, the Boomerang, the Bomber's blasts, the Spartan's spear behind its shield).
 */
export const SPIDER_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'spider',
    y: 'brawler',
    intended: 'even',
  },
  {
    x: 'spider',
    y: 'speedster',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'spider',
    y: 'vampire',
    intended: 'even',
  },
  {
    x: 'spider',
    y: 'archer',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'spider',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'spider',
    y: 'frost',
    intended: 'even',
  },
  {
    x: 'spider',
    y: 'thorns',
    intended: 'even',
  },
  {
    x: 'spider',
    y: 'venom',
    intended: 'even',
  },
  {
    x: 'spider',
    y: 'berserker',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'spider',
    y: 'sniper',
    intended: 'even',
  },
  {
    x: 'spider',
    y: 'quake',
    intended: 'even',
  },
  {
    x: 'spider',
    y: 'magnet',
    intended: 'even',
  },
  {
    x: 'spider',
    y: 'ghost',
    intended: 'even',
  },
  {
    x: 'spider',
    y: 'necromancer',
    intended: 'even',
  },
  {
    x: 'spider',
    y: 'chrono',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'spider',
    y: 'titan',
    intended: 'even',
  },
  {
    x: 'spider',
    y: 'inferno',
    intended: 'even',
  },
  {
    x: 'spider',
    y: 'boomerang',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'spider',
    y: 'bomber',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'spider',
    y: 'spartan',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'spider',
    y: 'bloom',
    intended: 'even',
  },
];
