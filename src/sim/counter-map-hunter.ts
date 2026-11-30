// Counter-map entries for the Hunter (ADR 0091): every pair of it with another ball, labelled from
// the full 500-seed `pnpm balance` run of ruleset 24 by the one rule (ADR 0073).
import type { CounterEntry } from './counter-map.ts';

/**
 * Its bump lands harder the slower its prey is moving and softer on fast prey; its snares hold a
 * ball that runs into one. Slow prey (the Frost, the shielded Spartan) takes its hardest bumps;
 * fast prey (the Speedster, the charging Jouster) takes its softest.
 */
export const HUNTER_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'hunter',
    y: 'brawler',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'speedster',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'hunter',
    y: 'vampire',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'archer',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'hunter',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'frost',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'hunter',
    y: 'thorns',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'venom',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'berserker',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'sniper',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'quake',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'magnet',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'ghost',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'necromancer',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'chrono',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'titan',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'inferno',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'boomerang',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'bomber',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'hunter',
    y: 'spartan',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'hunter',
    y: 'bloom',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'hex',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'hunter',
    y: 'spider',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'hunter',
    y: 'battery',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'hunter',
    y: 'slime',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'hunter',
    y: 'balloon',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'banshee',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'hunter',
    y: 'kraken',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'hunter',
    y: 'mirage',
    intended: 'even',
  },
  {
    x: 'hunter',
    y: 'jouster',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'hunter',
    y: 'tortoise',
    intended: 'x',
    level: 'strong',
  },
];
