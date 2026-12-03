// Counter-map entries for Poseidon (ADR 0096): every pair of it with another ball, labelled from
// the full 500-seed `pnpm balance` run of ruleset 25 by the one rule (ADR 0073).
// Its pairs with Ra are in counter-map-ra.ts.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * Every 3 s its wave carries its enemy to the far wall, which hurts (14); its own bump is light.
 * Balls that need their place on the court (the Spider's webs, the Hunter's snares) or answer only
 * bumps (Thorns) lose to it; heavy balls (the grown Titan) and head-on chargers beat it.
 */
export const POSEIDON_ENTRIES: readonly CounterEntry[] = [
  pair('poseidon', 'spider', 'x', 'strong'),
  pair('poseidon', 'thorns', 'x', 'strong'),
  pair('poseidon', 'bloom', 'x', 'edge'),
  pair('poseidon', 'frost', 'x', 'edge'),
  pair('poseidon', 'chrono', 'x', 'edge'),
  pair('poseidon', 'hunter', 'x', 'edge'),
  pair('poseidon', 'brawler', 'even'),
  pair('poseidon', 'slime', 'even'),
  pair('poseidon', 'kraken', 'even'),
  pair('poseidon', 'battery', 'even'),
  pair('poseidon', 'spartan', 'even'),
  pair('poseidon', 'necromancer', 'even'),
  pair('poseidon', 'vampire', 'even'),
  pair('poseidon', 'tortoise', 'even'),
  pair('poseidon', 'mirage', 'even'),
  pair('poseidon', 'balloon', 'even'),
  pair('poseidon', 'hex', 'even'),
  pair('poseidon', 'banshee', 'even'),
  pair('poseidon', 'inferno', 'even'),
  pair('poseidon', 'sniper', 'even'),
  pair('poseidon', 'hydra', 'even'),
  pair('poseidon', 'storm', 'even'),
  pair('poseidon', 'speedster', 'even'),
  pair('poseidon', 'boomerang', 'even'),
  pair('poseidon', 'archer', 'even'),
  pair('poseidon', 'venom', 'even'),
  pair('poseidon', 'berserker', 'even'),
  pair('poseidon', 'bomber', 'y', 'edge'),
  pair('poseidon', 'quake', 'y', 'edge'),
  pair('poseidon', 'magnet', 'y', 'edge'),
  pair('poseidon', 'ghost', 'y', 'edge'),
  pair('poseidon', 'titan', 'y', 'strong'),
  pair('poseidon', 'jouster', 'y', 'strong'),
];
