// Counter-map entries for the Pirate (ADR 0105): every pair of it with another ball, labelled from
// the full 500-seed `pnpm balance` run of ruleset 27 by the one rule (ADR 0073).
// Its pairs with the Scorpion are in their own files.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * A tough ship whose broadsides hit whatever runs alongside it. Balls that heal off bumps or take
 * shots harder lose to it; balls that turn or dodge its big shots beat it.
 */
export const PIRATE_ENTRIES: readonly CounterEntry[] = [
  pair('pirate', 'vampire', 'x', 'strong'),
  pair('pirate', 'balloon', 'x', 'strong'),
  pair('pirate', 'spider', 'x', 'edge'),
  pair('pirate', 'tortoise', 'x', 'edge'),
  pair('pirate', 'inferno', 'x', 'edge'),
  pair('pirate', 'spartan', 'x', 'edge'),
  pair('pirate', 'brawler', 'x', 'edge'),
  pair('pirate', 'thorns', 'x', 'edge'),
  pair('pirate', 'boomerang', 'x', 'edge'),
  pair('pirate', 'jouster', 'even'),
  pair('pirate', 'archer', 'even'),
  pair('pirate', 'poseidon', 'even'),
  pair('pirate', 'venom', 'even'),
  pair('pirate', 'frost', 'even'),
  pair('pirate', 'hunter', 'even'),
  pair('pirate', 'berserker', 'even'),
  pair('pirate', 'battery', 'even'),
  pair('pirate', 'magnet', 'even'),
  pair('pirate', 'sniper', 'even'),
  pair('pirate', 'titan', 'even'),
  pair('pirate', 'hex', 'even'),
  pair('pirate', 'kraken', 'even'),
  pair('pirate', 'banshee', 'even'),
  pair('pirate', 'quake', 'even'),
  pair('pirate', 'bloom', 'even'),
  pair('pirate', 'bomber', 'even'),
  pair('pirate', 'speedster', 'even'),
  pair('pirate', 'hydra', 'even'),
  pair('pirate', 'storm', 'even'),
  pair('pirate', 'ra', 'even'),
  pair('pirate', 'mole', 'even'),
  pair('pirate', 'golem', 'even'),
  pair('pirate', 'ghost', 'even'),
  pair('pirate', 'necromancer', 'even'),
  pair('pirate', 'trickster', 'y', 'edge'),
  pair('pirate', 'slime', 'even'),
  pair('pirate', 'chrono', 'y', 'strong'),
  pair('pirate', 'mirage', 'y', 'strong'),
];
