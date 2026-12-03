// Counter-map entries for the Jouster (ADR 0077): every pair of it with another ball, measured at
// 500 seeds in ruleset 23. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * Its lance lands triple head-on and barely scratches at a glance. A still or frail target takes
 * the whole lance (the anchored Kraken, the Vampire, the Bloom between regrowths); spikes throw it
 * back, and the Slime's small halves and the wall-bouncing Quake turn its charges into glances.
 */
export const JOUSTER_ENTRIES: readonly CounterEntry[] = [
  pair('jouster', 'brawler', 'x', 'edge'),
  pair('jouster', 'speedster', 'even'),
  pair('jouster', 'vampire', 'x', 'strong'),
  pair('jouster', 'archer', 'x', 'edge'),
  pair('jouster', 'storm', 'even'),
  pair('jouster', 'frost', 'even'),
  pair('jouster', 'thorns', 'y', 'strong'),
  pair('jouster', 'venom', 'y', 'edge'),
  pair('jouster', 'berserker', 'even'),
  pair('jouster', 'sniper', 'even'),
  pair('jouster', 'quake', 'y', 'strong'),
  pair('jouster', 'magnet', 'x', 'edge'),
  pair('jouster', 'ghost', 'even'),
  pair('jouster', 'necromancer', 'even'),
  pair('jouster', 'chrono', 'even'),
  pair('jouster', 'titan', 'even'),
  pair('jouster', 'inferno', 'even'),
  pair('jouster', 'boomerang', 'x', 'edge'),
  pair('jouster', 'bomber', 'even'),
  pair('jouster', 'spartan', 'even'),
  pair('jouster', 'bloom', 'x', 'strong'),
  pair('jouster', 'hex', 'even'),
  pair('jouster', 'spider', 'even'),
  pair('jouster', 'battery', 'even'),
  pair('jouster', 'slime', 'y', 'strong'),
  pair('jouster', 'balloon', 'even'),
  pair('jouster', 'banshee', 'x', 'edge'),
  pair('jouster', 'kraken', 'x', 'strong'),
  pair('jouster', 'mirage', 'even'),
];
