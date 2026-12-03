// Counter-map entries for the Hydra (ADR 0096): every pair of it with another ball, labelled from
// the full 500-seed `pnpm balance` run of ruleset 25 by the one rule (ADR 0073).
// Its pairs with Ra and Poseidon are in counter-map-ra.ts and counter-map-poseidon.ts.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * Every big hit it takes (10 or more) grows a head that bites harder and slows it. Hard hitters
 * feed it heads; small hits (poison, burns, shockwaves, light shots) grow nothing and win.
 */
export const HYDRA_ENTRIES: readonly CounterEntry[] = [
  pair('hydra', 'tortoise', 'x', 'strong'),
  pair('hydra', 'necromancer', 'x', 'strong'),
  pair('hydra', 'battery', 'x', 'strong'),
  pair('hydra', 'mirage', 'x', 'strong'),
  pair('hydra', 'berserker', 'x', 'strong'),
  pair('hydra', 'magnet', 'x', 'edge'),
  pair('hydra', 'brawler', 'x', 'edge'),
  pair('hydra', 'ghost', 'x', 'edge'),
  pair('hydra', 'balloon', 'x', 'edge'),
  pair('hydra', 'vampire', 'x', 'edge'),
  pair('hydra', 'chrono', 'x', 'edge'),
  pair('hydra', 'speedster', 'x', 'edge'),
  pair('hydra', 'titan', 'even'),
  pair('hydra', 'archer', 'even'),
  pair('hydra', 'slime', 'even'),
  pair('hydra', 'hex', 'even'),
  pair('hydra', 'frost', 'even'),
  pair('hydra', 'bloom', 'even'),
  pair('hydra', 'kraken', 'even'),
  pair('hydra', 'spider', 'even'),
  pair('hydra', 'spartan', 'even'),
  pair('hydra', 'storm', 'even'),
  pair('hydra', 'bomber', 'even'),
  pair('hydra', 'jouster', 'even'),
  pair('hydra', 'sniper', 'even'),
  pair('hydra', 'banshee', 'y', 'edge'),
  pair('hydra', 'quake', 'y', 'edge'),
  pair('hydra', 'thorns', 'y', 'edge'),
  pair('hydra', 'hunter', 'y', 'strong'),
  pair('hydra', 'boomerang', 'y', 'strong'),
  pair('hydra', 'inferno', 'y', 'strong'),
  pair('hydra', 'venom', 'y', 'strong'),
];
