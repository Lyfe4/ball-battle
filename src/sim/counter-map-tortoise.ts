// Counter-map entries for the Tortoise (ADR 0091): every pair of it with another ball, labelled from
// the full 500-seed `pnpm balance` run of ruleset 24 by the one rule (ADR 0073). Its pair with the
// Hunter is in counter-map-hunter.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * Its shell takes 3 off every hit, at most half: balls that win by many small hits lose half of each (the Venom's poison, the Boomerang's two-way throws, the Speedster's many bumps, the Necromancer's bites, the Quake's shockwaves, the Inferno's burns). Big single hits barely notice it; the wail skips it; a slow plain bumper is what the Frost slows and the Bloom outlasts.
 */
export const TORTOISE_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'tortoise',
    y: 'brawler',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'speedster',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'tortoise',
    y: 'vampire',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'archer',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'frost',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'tortoise',
    y: 'thorns',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'venom',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'tortoise',
    y: 'berserker',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'sniper',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'quake',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'tortoise',
    y: 'magnet',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'ghost',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'necromancer',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'tortoise',
    y: 'chrono',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'titan',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'tortoise',
    y: 'inferno',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'tortoise',
    y: 'boomerang',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'tortoise',
    y: 'bomber',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'tortoise',
    y: 'spartan',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'bloom',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'tortoise',
    y: 'hex',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'spider',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'battery',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'slime',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'balloon',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'banshee',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'tortoise',
    y: 'kraken',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'tortoise',
    y: 'mirage',
    intended: 'even',
  },
  {
    x: 'tortoise',
    y: 'jouster',
    intended: 'even',
  },
];
