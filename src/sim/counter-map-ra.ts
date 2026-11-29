// Counter-map entries for Ra (ADR 0096): every pair of it with another ball, labelled from
// the full 500-seed `pnpm balance` run of ruleset 25 by the one rule (ADR 0073).
import type { CounterEntry } from './counter-map.ts';

/**
 * It flares after 5.5 s unhurt, burning every ball near it for 38; any hit starts the charge again.
 * Balls that hit it often, even lightly (shots, burns, webs, shockwaves), keep it from ever
 * flaring; slow, sturdy or healing balls that bump it seldom let it charge and eat the flare.
 */
export const RA_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'ra',
    y: 'bloom',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'ra',
    y: 'vampire',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'ra',
    y: 'frost',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'ra',
    y: 'tortoise',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'ra',
    y: 'mirage',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'ra',
    y: 'brawler',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'ra',
    y: 'berserker',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'ra',
    y: 'balloon',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'ra',
    y: 'magnet',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'ra',
    y: 'ghost',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'ra',
    y: 'slime',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'ra',
    y: 'hydra',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'ra',
    y: 'banshee',
    intended: 'even',
  },
  {
    x: 'ra',
    y: 'thorns',
    intended: 'even',
  },
  {
    x: 'ra',
    y: 'hex',
    intended: 'even',
  },
  {
    x: 'ra',
    y: 'spartan',
    intended: 'even',
  },
  {
    x: 'ra',
    y: 'hunter',
    intended: 'even',
  },
  {
    x: 'ra',
    y: 'speedster',
    intended: 'even',
  },
  {
    x: 'ra',
    y: 'battery',
    intended: 'even',
  },
  {
    x: 'ra',
    y: 'chrono',
    intended: 'even',
  },
  {
    x: 'ra',
    y: 'necromancer',
    intended: 'even',
  },
  {
    x: 'ra',
    y: 'sniper',
    intended: 'even',
  },
  {
    x: 'ra',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'ra',
    y: 'titan',
    intended: 'even',
  },
  {
    x: 'ra',
    y: 'bomber',
    intended: 'even',
  },
  {
    x: 'ra',
    y: 'venom',
    intended: 'even',
  },
  {
    x: 'ra',
    y: 'spider',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'ra',
    y: 'kraken',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'ra',
    y: 'quake',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'ra',
    y: 'jouster',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'ra',
    y: 'poseidon',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'ra',
    y: 'inferno',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'ra',
    y: 'boomerang',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'ra',
    y: 'archer',
    intended: 'y',
    level: 'strong',
  },
];
