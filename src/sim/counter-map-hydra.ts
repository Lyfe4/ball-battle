// Counter-map entries for the Hydra (ADR 0096): every pair of it with another ball, labelled from
// the full 500-seed `pnpm balance` run of ruleset 25 by the one rule (ADR 0073).
// Its pairs with Ra and Poseidon are in counter-map-ra.ts and counter-map-poseidon.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * Every big hit it takes (10 or more) grows a head that bites harder and slows it. Hard hitters
 * feed it heads; small hits (poison, burns, shockwaves, light shots) grow nothing and win.
 */
export const HYDRA_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'hydra',
    y: 'tortoise',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'hydra',
    y: 'necromancer',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'hydra',
    y: 'battery',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'hydra',
    y: 'mirage',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'hydra',
    y: 'berserker',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'hydra',
    y: 'magnet',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'hydra',
    y: 'brawler',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'hydra',
    y: 'ghost',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'hydra',
    y: 'balloon',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'hydra',
    y: 'vampire',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'hydra',
    y: 'chrono',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'hydra',
    y: 'speedster',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'hydra',
    y: 'titan',
    intended: 'even',
  },
  {
    x: 'hydra',
    y: 'archer',
    intended: 'even',
  },
  {
    x: 'hydra',
    y: 'slime',
    intended: 'even',
  },
  {
    x: 'hydra',
    y: 'hex',
    intended: 'even',
  },
  {
    x: 'hydra',
    y: 'frost',
    intended: 'even',
  },
  {
    x: 'hydra',
    y: 'bloom',
    intended: 'even',
  },
  {
    x: 'hydra',
    y: 'kraken',
    intended: 'even',
  },
  {
    x: 'hydra',
    y: 'spider',
    intended: 'even',
  },
  {
    x: 'hydra',
    y: 'spartan',
    intended: 'even',
  },
  {
    x: 'hydra',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'hydra',
    y: 'bomber',
    intended: 'even',
  },
  {
    x: 'hydra',
    y: 'jouster',
    intended: 'even',
  },
  {
    x: 'hydra',
    y: 'sniper',
    intended: 'even',
  },
  {
    x: 'hydra',
    y: 'banshee',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'hydra',
    y: 'quake',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'hydra',
    y: 'thorns',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'hydra',
    y: 'hunter',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'hydra',
    y: 'boomerang',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'hydra',
    y: 'inferno',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'hydra',
    y: 'venom',
    intended: 'y',
    level: 'strong',
  },
];
