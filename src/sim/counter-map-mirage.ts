// Counter-map entries for the Mirage (ADR 0077): every pair of it with another ball, measured at
// 500 seeds in ruleset 23. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * Aimed attacks go for its shimmering copy: the Archer's arrows and the Boomerang's throws pop air
 * while the real Mirage bumps in. Nothing else is fooled: spikes, poison, tentacles, a curse and a
 * heal from bumps all find the real ball, and its heavy bump feeds the Thorns and the Vampire.
 */
export const MIRAGE_ENTRIES: readonly CounterEntry[] = [
  pair('mirage', 'brawler', 'even'),
  pair('mirage', 'speedster', 'even'),
  pair('mirage', 'vampire', 'y', 'edge'),
  pair('mirage', 'archer', 'x', 'strong'),
  pair('mirage', 'storm', 'even'),
  pair('mirage', 'frost', 'even'),
  pair('mirage', 'thorns', 'y', 'strong'),
  pair('mirage', 'venom', 'y', 'edge'),
  pair('mirage', 'berserker', 'even'),
  pair('mirage', 'sniper', 'even'),
  pair('mirage', 'quake', 'even'),
  pair('mirage', 'magnet', 'even'),
  pair('mirage', 'ghost', 'even'),
  pair('mirage', 'necromancer', 'even'),
  pair('mirage', 'chrono', 'even'),
  pair('mirage', 'titan', 'even'),
  pair('mirage', 'inferno', 'even'),
  pair('mirage', 'boomerang', 'x', 'strong'),
  pair('mirage', 'bomber', 'even'),
  pair('mirage', 'spartan', 'x', 'edge'),
  pair('mirage', 'bloom', 'y', 'edge'),
  pair('mirage', 'hex', 'y', 'strong'),
  pair('mirage', 'spider', 'even'),
  pair('mirage', 'battery', 'even'),
  pair('mirage', 'slime', 'even'),
  pair('mirage', 'balloon', 'even'),
  pair('mirage', 'banshee', 'even'),
  pair('mirage', 'kraken', 'y', 'edge'),
];
