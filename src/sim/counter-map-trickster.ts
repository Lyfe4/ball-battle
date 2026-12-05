// Counter-map entries for the Trickster (ADR 0105): every pair of it with another ball, labelled from
// the full 500-seed `pnpm balance` run of ruleset 27 by the one rule (ADR 0073).
// Its pairs with the Scorpion, Pirate are in their own files.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * While its ring is full it turns the next enemy ability hit back on whoever sent it (ADR 0104).
 * Balls whose plan is one big ability hit are beaten by their own; balls that only bump give it
 * nothing to turn.
 */
export const TRICKSTER_ENTRIES: readonly CounterEntry[] = [
  pair('trickster', 'sniper', 'x', 'strong'),
  pair('trickster', 'spartan', 'x', 'strong'),
  pair('trickster', 'storm', 'x', 'edge'),
  pair('trickster', 'necromancer', 'x', 'strong'),
  pair('trickster', 'archer', 'even'),
  pair('trickster', 'boomerang', 'even'),
  pair('trickster', 'tortoise', 'even'),
  pair('trickster', 'battery', 'even'),
  pair('trickster', 'berserker', 'even'),
  pair('trickster', 'magnet', 'even'),
  pair('trickster', 'mirage', 'even'),
  pair('trickster', 'speedster', 'x', 'edge'),
  pair('trickster', 'hunter', 'even'),
  pair('trickster', 'chrono', 'even'),
  pair('trickster', 'inferno', 'even'),
  pair('trickster', 'slime', 'even'),
  pair('trickster', 'balloon', 'even'),
  pair('trickster', 'vampire', 'y', 'edge'),
  pair('trickster', 'titan', 'even'),
  pair('trickster', 'brawler', 'even'),
  pair('trickster', 'bomber', 'x', 'edge'),
  pair('trickster', 'ghost', 'even'),
  pair('trickster', 'venom', 'even'),
  pair('trickster', 'mole', 'x', 'strong'),
  pair('trickster', 'spider', 'even'),
  pair('trickster', 'bloom', 'y', 'edge'),
  pair('trickster', 'jouster', 'y', 'edge'),
  pair('trickster', 'banshee', 'y', 'edge'),
  pair('trickster', 'poseidon', 'x', 'edge'),
  pair('trickster', 'hex', 'x', 'strong'),
  pair('trickster', 'kraken', 'x', 'edge'),
  pair('trickster', 'frost', 'y', 'edge'),
  pair('trickster', 'quake', 'even'),
  pair('trickster', 'ra', 'even'),
  pair('trickster', 'hydra', 'y', 'strong'),
  pair('trickster', 'golem', 'y', 'strong'),
  pair('trickster', 'thorns', 'even'),
];
