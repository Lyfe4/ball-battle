// Counter-map entries for the reworked Ghost (ADR 0049): every pair of it with another ball. The map is in
// counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * The reworked Ghost phases for just over a second in every four, and then nothing touches it: balls,
 * shots, skulls and bombs pass through, and no hit lands. Passing through a ball deals its spectral
 * hit. Over a quarter of every kind of hit misses alike, so it beats only the balls whose damage comes as
 * a steady drip after the touch (Venom's poison, the Hex's curse), and loses to the Bloom, which
 * regrows between its spread-out hits.
 */
export const GHOST_ENTRIES: readonly CounterEntry[] = [
  pair('ghost', 'brawler', 'even'),
  pair('ghost', 'speedster', 'x', 'edge'),
  pair('ghost', 'vampire', 'x', 'edge'),
  pair('archer', 'ghost', 'even'),
  pair('storm', 'ghost', 'even'),
  pair('ghost', 'frost', 'even'),
  pair('ghost', 'thorns', 'even'),
  pair('ghost', 'venom', 'x', 'strong'),
  pair('ghost', 'berserker', 'even'),
  pair('sniper', 'ghost', 'even'),
  pair('quake', 'ghost', 'even'),
  pair('ghost', 'magnet', 'even'),
  pair('ghost', 'necromancer', 'even'),
  pair('chrono', 'ghost', 'y', 'edge'),
  pair('ghost', 'titan', 'even'),
  pair('ghost', 'inferno', 'even'),
  pair('boomerang', 'ghost', 'even'),
  pair('ghost', 'bomber', 'y', 'edge'),
  pair('spartan', 'ghost', 'even'),
  pair('ghost', 'bloom', 'y', 'strong'),
];
