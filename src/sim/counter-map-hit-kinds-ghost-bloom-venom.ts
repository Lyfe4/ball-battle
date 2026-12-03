// Counter-map entries from the roster redesign's second group (ADR 0045): every pair of the Chrono,
// Guardian, Ghost, Bloom or Venom with a ball outside the first group, each pair in the file of the
// first of its balls in that order. Pairs with a first-group ball stay in the
// counter-map-rules-out-*.ts files. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * The Ghost, the Bloom and the Venom. Every edge here is a kind of hit meeting a defence that works the same on any
 * ball: a rewind undoes a big hit, armor takes a bit off every hit (a big share of a small one), a
 * fade makes the hits just after a hit miss, regrowth heals all the time, and poison ticks are small.
 */
export const HIT_KIND_GHOST_BLOOM_VENOM_ENTRIES: readonly CounterEntry[] = [
  pair('bloom', 'brawler', 'even'),
  pair('bloom', 'speedster', 'even'),
  pair('bloom', 'frost', 'x', 'strong'),
  pair('bloom', 'thorns', 'x', 'edge'),
  pair('bloom', 'venom', 'y', 'strong'),
  pair('bloom', 'magnet', 'even'),
  pair('bloom', 'necromancer', 'even'),
  pair('bloom', 'titan', 'y', 'edge'),
  pair('bloom', 'inferno', 'y', 'strong'),
  pair('bloom', 'bomber', 'y', 'edge'),
  pair('venom', 'brawler', 'even'),
  pair('venom', 'speedster', 'x', 'edge'),
  pair('venom', 'frost', 'even'),
  pair('venom', 'thorns', 'x', 'strong'),
  pair('venom', 'magnet', 'even'),
  pair('venom', 'necromancer', 'x', 'edge'),
  pair('venom', 'titan', 'even'),
  pair('venom', 'inferno', 'even'),
  pair('venom', 'bomber', 'even'),
];
