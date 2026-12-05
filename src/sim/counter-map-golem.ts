// Counter-map entries for the Golem (ADR 0105): every pair of it with another ball, labelled from
// the full 500-seed `pnpm balance` run of ruleset 27 by the one rule (ADR 0073).
// Its pairs with the Scorpion, Trickster, Pirate are in their own files.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * Stone: the part of any single hit past its cap lands at a share. Big single hits break on it;
 * small, steady hits land whole and wear it down.
 */
export const GOLEM_ENTRIES: readonly CounterEntry[] = [
  pair('golem', 'brawler', 'x', 'strong'),
  pair('golem', 'magnet', 'x', 'strong'),
  pair('golem', 'battery', 'x', 'edge'),
  pair('golem', 'jouster', 'x', 'edge'),
  pair('golem', 'tortoise', 'x', 'edge'),
  pair('golem', 'mirage', 'x', 'edge'),
  pair('golem', 'balloon', 'even'),
  pair('golem', 'storm', 'even'),
  pair('golem', 'hydra', 'even'),
  pair('golem', 'titan', 'even'),
  pair('golem', 'vampire', 'even'),
  pair('golem', 'berserker', 'even'),
  pair('golem', 'bomber', 'even'),
  pair('golem', 'slime', 'even'),
  pair('golem', 'necromancer', 'even'),
  pair('golem', 'chrono', 'even'),
  pair('golem', 'spartan', 'even'),
  pair('golem', 'hunter', 'even'),
  pair('golem', 'ra', 'even'),
  pair('golem', 'speedster', 'even'),
  pair('golem', 'ghost', 'even'),
  pair('golem', 'inferno', 'even'),
  pair('golem', 'spider', 'even'),
  pair('golem', 'hex', 'y', 'edge'),
  pair('golem', 'boomerang', 'y', 'edge'),
  pair('golem', 'sniper', 'y', 'edge'),
  pair('golem', 'banshee', 'y', 'edge'),
  pair('golem', 'frost', 'y', 'edge'),
  pair('golem', 'quake', 'y', 'edge'),
  pair('golem', 'venom', 'y', 'edge'),
  pair('golem', 'mole', 'y', 'edge'),
  pair('golem', 'bloom', 'y', 'edge'),
  pair('golem', 'archer', 'y', 'edge'),
  pair('golem', 'poseidon', 'y', 'edge'),
  pair('golem', 'kraken', 'y', 'strong'),
  pair('golem', 'thorns', 'y', 'strong'),
];
