// Counter-map entries for the Scorpion (ADR 0105): every pair of it with another ball, labelled from
// the full 500-seed `pnpm balance` run of ruleset 27 by the one rule (ADR 0073).
// Its pairs with the other new balls are here.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * Its tail stings an enemy that comes close and flings it back before its bump lands. Balls that
 * only hurt by coming close are turned away; shots, area hits and grips never come within reach.
 */
export const SCORPION_ENTRIES: readonly CounterEntry[] = [
  pair('scorpion', 'hydra', 'x', 'strong'),
  pair('scorpion', 'battery', 'x', 'strong'),
  pair('scorpion', 'golem', 'x', 'strong'),
  pair('scorpion', 'chrono', 'x', 'strong'),
  pair('scorpion', 'hunter', 'x', 'strong'),
  pair('scorpion', 'trickster', 'even'),
  pair('scorpion', 'brawler', 'x', 'edge'),
  pair('scorpion', 'mirage', 'x', 'edge'),
  pair('scorpion', 'balloon', 'x', 'edge'),
  pair('scorpion', 'thorns', 'x', 'edge'),
  pair('scorpion', 'magnet', 'x', 'edge'),
  pair('scorpion', 'ra', 'x', 'edge'),
  pair('scorpion', 'spider', 'x', 'edge'),
  pair('scorpion', 'vampire', 'even'),
  pair('scorpion', 'frost', 'even'),
  pair('scorpion', 'ghost', 'even'),
  pair('scorpion', 'slime', 'even'),
  pair('scorpion', 'speedster', 'even'),
  pair('scorpion', 'venom', 'even'),
  pair('scorpion', 'titan', 'even'),
  pair('scorpion', 'berserker', 'even'),
  pair('scorpion', 'necromancer', 'even'),
  pair('scorpion', 'hex', 'even'),
  pair('scorpion', 'storm', 'even'),
  pair('scorpion', 'jouster', 'even'),
  pair('scorpion', 'spartan', 'even'),
  pair('scorpion', 'tortoise', 'even'),
  pair('scorpion', 'sniper', 'y', 'edge'),
  pair('scorpion', 'bloom', 'y', 'edge'),
  pair('scorpion', 'mole', 'y', 'edge'),
  pair('scorpion', 'boomerang', 'y', 'edge'),
  pair('scorpion', 'bomber', 'y', 'edge'),
  pair('scorpion', 'banshee', 'y', 'edge'),
  pair('scorpion', 'kraken', 'y', 'edge'),
  pair('scorpion', 'pirate', 'y', 'edge'),
  pair('scorpion', 'inferno', 'y', 'strong'),
  pair('scorpion', 'poseidon', 'y', 'strong'),
  pair('scorpion', 'archer', 'y', 'strong'),
  pair('scorpion', 'quake', 'y', 'strong'),
];
