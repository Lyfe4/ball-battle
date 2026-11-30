// Counter-map entries for the Slime (ADR 0060): every pair of it with another ball, measured at 500
// seeds in ruleset 19. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * At half health the Slime splits into two small, quick slimes, and the enemy must finish both. So
 * it beats the balls that win with one aimed hit at a time (an arrow, a heavy shot only ever
 * finishes one half), and loses to the balls that gain from two bodies: the Spider's webs catch
 * both halves, and the Vampire drinks from two.
 */
export const SLIME_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'slime',
    y: 'brawler',
    intended: 'even',
  },
  {
    x: 'slime',
    y: 'speedster',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'slime',
    y: 'vampire',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'slime',
    y: 'archer',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'slime',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'slime',
    y: 'frost',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'slime',
    y: 'thorns',
    intended: 'even',
  },
  {
    x: 'slime',
    y: 'venom',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'slime',
    y: 'berserker',
    intended: 'even',
  },
  {
    x: 'slime',
    y: 'sniper',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'slime',
    y: 'quake',
    intended: 'even',
  },
  {
    x: 'slime',
    y: 'magnet',
    intended: 'even',
  },
  {
    x: 'slime',
    y: 'ghost',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'slime',
    y: 'necromancer',
    intended: 'even',
  },
  {
    x: 'slime',
    y: 'chrono',
    intended: 'even',
  },
  {
    x: 'slime',
    y: 'titan',
    intended: 'even',
  },
  {
    x: 'slime',
    y: 'inferno',
    intended: 'even',
  },
  {
    x: 'slime',
    y: 'boomerang',
    intended: 'even',
  },
  {
    x: 'slime',
    y: 'bomber',
    intended: 'even',
  },
  {
    x: 'slime',
    y: 'spartan',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'slime',
    y: 'bloom',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'slime',
    y: 'hex',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'slime',
    y: 'spider',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'slime',
    y: 'battery',
    intended: 'even',
  },
];
