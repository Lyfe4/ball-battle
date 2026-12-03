// Counter-map entries for Ra (ADR 0096): every pair of it with another ball, labelled from
// the full 500-seed `pnpm balance` run of ruleset 25 by the one rule (ADR 0073).
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * It flares after 5.5 s unhurt, burning every ball near it for 38; any hit starts the charge again.
 * Balls that hit it often, even lightly (shots, burns, webs, shockwaves), keep it from ever
 * flaring; slow, sturdy or healing balls that bump it seldom let it charge and eat the flare.
 */
export const RA_ENTRIES: readonly CounterEntry[] = [
  pair('ra', 'bloom', 'x', 'strong'),
  pair('ra', 'vampire', 'x', 'strong'),
  pair('ra', 'frost', 'x', 'strong'),
  pair('ra', 'tortoise', 'x', 'strong'),
  pair('ra', 'mirage', 'x', 'strong'),
  pair('ra', 'brawler', 'x', 'edge'),
  pair('ra', 'berserker', 'x', 'edge'),
  pair('ra', 'balloon', 'x', 'edge'),
  pair('ra', 'magnet', 'x', 'edge'),
  pair('ra', 'ghost', 'x', 'edge'),
  pair('ra', 'slime', 'x', 'edge'),
  pair('ra', 'hydra', 'x', 'edge'),
  pair('ra', 'banshee', 'even'),
  pair('ra', 'thorns', 'even'),
  pair('ra', 'hex', 'even'),
  pair('ra', 'spartan', 'even'),
  pair('ra', 'hunter', 'even'),
  pair('ra', 'speedster', 'even'),
  pair('ra', 'battery', 'even'),
  pair('ra', 'chrono', 'even'),
  pair('ra', 'necromancer', 'even'),
  pair('ra', 'sniper', 'even'),
  pair('ra', 'storm', 'even'),
  pair('ra', 'titan', 'even'),
  pair('ra', 'bomber', 'even'),
  pair('ra', 'venom', 'even'),
  pair('ra', 'spider', 'y', 'edge'),
  pair('ra', 'kraken', 'y', 'edge'),
  pair('ra', 'quake', 'y', 'edge'),
  pair('ra', 'jouster', 'y', 'edge'),
  pair('ra', 'poseidon', 'y', 'edge'),
  pair('ra', 'inferno', 'y', 'strong'),
  pair('ra', 'boomerang', 'y', 'strong'),
  pair('ra', 'archer', 'y', 'strong'),
];
