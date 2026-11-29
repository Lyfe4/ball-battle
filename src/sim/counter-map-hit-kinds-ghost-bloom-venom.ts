// Counter-map entries from the roster redesign's second group (ADR 0045): every pair of the Chrono,
// Guardian, Ghost, Bloom or Venom with a ball outside the first group, each pair in the file of the
// first of its balls in that order. Pairs with a first-group ball stay in the
// counter-map-rules-out-*.ts files. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * The Ghost, the Bloom and the Venom. Every edge here is a kind of hit meeting a defence that works the same on any
 * ball: a rewind undoes a big hit, armor takes a bit off every hit (a big share of a small one), a
 * fade makes the hits just after a hit miss, regrowth heals all the time, and poison ticks are small.
 */
export const HIT_KIND_GHOST_BLOOM_VENOM_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'bloom',
    y: 'brawler',
    intended: 'even',
  },
  {
    x: 'bloom',
    y: 'speedster',
    intended: 'even',
  },
  {
    x: 'bloom',
    y: 'frost',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'bloom',
    y: 'thorns',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'bloom',
    y: 'venom',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'bloom',
    y: 'magnet',
    intended: 'even',
  },
  {
    x: 'bloom',
    y: 'necromancer',
    intended: 'even',
  },
  {
    x: 'bloom',
    y: 'titan',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'bloom',
    y: 'inferno',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'bloom',
    y: 'bomber',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'venom',
    y: 'brawler',
    intended: 'even',
  },
  {
    x: 'venom',
    y: 'speedster',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'venom',
    y: 'frost',
    intended: 'even',
  },
  {
    x: 'venom',
    y: 'thorns',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'venom',
    y: 'magnet',
    intended: 'even',
  },
  {
    x: 'venom',
    y: 'necromancer',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'venom',
    y: 'titan',
    intended: 'even',
  },
  {
    x: 'venom',
    y: 'inferno',
    intended: 'even',
  },
  {
    x: 'venom',
    y: 'bomber',
    intended: 'even',
  },
];
