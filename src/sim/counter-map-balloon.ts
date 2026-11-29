// Counter-map entries for the Balloon (ADR 0075): every pair of it with another ball, measured at
// 500 seeds in ruleset 22. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * It floats: fire, bombs, shockwaves and lightning land at half, but every shot hits it harder. So
 * it beats the balls that win through the court (the Inferno, Bomber, Storm and Quake) and loses
 * to the shooters (the Archer, Sniper and Boomerang). Bumps, curses and heals meet it as anyone.
 */
export const BALLOON_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'balloon',
    y: 'brawler',
    intended: 'even',
  },
  {
    x: 'balloon',
    y: 'speedster',
    intended: 'even',
  },
  {
    x: 'balloon',
    y: 'vampire',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'balloon',
    y: 'archer',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'balloon',
    y: 'storm',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'balloon',
    y: 'frost',
    intended: 'even',
  },
  {
    x: 'balloon',
    y: 'thorns',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'balloon',
    y: 'venom',
    intended: 'even',
  },
  {
    x: 'balloon',
    y: 'berserker',
    intended: 'even',
  },
  {
    x: 'balloon',
    y: 'sniper',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'balloon',
    y: 'quake',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'balloon',
    y: 'magnet',
    intended: 'even',
  },
  {
    x: 'balloon',
    y: 'ghost',
    intended: 'even',
  },
  {
    x: 'balloon',
    y: 'necromancer',
    intended: 'even',
  },
  {
    x: 'balloon',
    y: 'chrono',
    intended: 'even',
  },
  {
    x: 'balloon',
    y: 'titan',
    intended: 'even',
  },
  {
    x: 'balloon',
    y: 'inferno',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'balloon',
    y: 'boomerang',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'balloon',
    y: 'bomber',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'balloon',
    y: 'spartan',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'balloon',
    y: 'bloom',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'balloon',
    y: 'hex',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'balloon',
    y: 'spider',
    intended: 'even',
  },
  {
    x: 'balloon',
    y: 'battery',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'balloon',
    y: 'slime',
    intended: 'even',
  },
  {
    x: 'balloon',
    y: 'banshee',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'balloon',
    y: 'kraken',
    intended: 'y',
    level: 'edge',
  },
];
