// Counter-map entries for the Mole (ADR 0105): every pair of it with another ball, labelled from
// the full 500-seed `pnpm balance` run of ruleset 27 by the one rule (ADR 0073).
// Its pairs with the Scorpion, Golem, Trickster, Pirate are in their own files.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * It tunnels at a far enemy and bursts up beside it. Balls that sit back behind zones, webs or
 * tentacles are dug under; hits that reach under ground, or a ball already phased, beat it.
 */
export const MOLE_ENTRIES: readonly CounterEntry[] = [
  pair('mole', 'poseidon', 'x', 'strong'),
  pair('mole', 'ra', 'x', 'strong'),
  pair('mole', 'spider', 'x', 'strong'),
  pair('mole', 'kraken', 'x', 'strong'),
  pair('mole', 'hunter', 'x', 'edge'),
  pair('mole', 'necromancer', 'x', 'edge'),
  pair('mole', 'brawler', 'even'),
  pair('mole', 'battery', 'even'),
  pair('mole', 'vampire', 'even'),
  pair('mole', 'boomerang', 'even'),
  pair('mole', 'frost', 'even'),
  pair('mole', 'hex', 'even'),
  pair('mole', 'thorns', 'even'),
  pair('mole', 'spartan', 'even'),
  pair('mole', 'mirage', 'even'),
  pair('mole', 'balloon', 'even'),
  pair('mole', 'inferno', 'even'),
  pair('mole', 'storm', 'even'),
  pair('mole', 'chrono', 'even'),
  pair('mole', 'archer', 'even'),
  pair('mole', 'tortoise', 'even'),
  pair('mole', 'venom', 'even'),
  pair('mole', 'sniper', 'even'),
  pair('mole', 'magnet', 'even'),
  pair('mole', 'speedster', 'even'),
  pair('mole', 'bloom', 'even'),
  pair('mole', 'bomber', 'even'),
  pair('mole', 'hydra', 'even'),
  pair('mole', 'slime', 'even'),
  pair('mole', 'berserker', 'y', 'edge'),
  pair('mole', 'titan', 'y', 'edge'),
  pair('mole', 'jouster', 'y', 'strong'),
  pair('mole', 'ghost', 'y', 'strong'),
  pair('mole', 'quake', 'y', 'strong'),
  pair('mole', 'banshee', 'y', 'strong'),
];
