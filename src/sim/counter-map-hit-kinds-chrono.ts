// Counter-map entries from the roster redesign's second group (ADR 0045): every pair of the Chrono,
// Ghost, Bloom or Venom with a ball outside the first group (the Spartan's are in
// counter-map-spartan.ts, ADR 0047), each pair in the file of the
// first of its balls in that order. Pairs with a first-group ball stay in the
// counter-map-rules-out-*.ts files. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * The Chrono. Every edge here is a kind of hit meeting a defence that works the same on any ball: a
 * rewind undoes a big hit, a fade makes the hits just after a hit miss, regrowth heals between hits,
 * and poison ticks are small.
 */
export const HIT_KIND_CHRONO_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'chrono',
    y: 'brawler',
    intended: 'even',
  },
  {
    x: 'chrono',
    y: 'speedster',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'chrono',
    y: 'frost',
    intended: 'even',
  },
  {
    x: 'chrono',
    y: 'thorns',
    intended: 'even',
  },
  {
    x: 'chrono',
    y: 'venom',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'chrono',
    y: 'magnet',
    intended: 'even',
  },
  {
    x: 'chrono',
    y: 'necromancer',
    intended: 'even',
  },
  {
    x: 'chrono',
    y: 'titan',
    intended: 'even',
  },
  {
    x: 'chrono',
    y: 'inferno',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'chrono',
    y: 'bomber',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'chrono',
    y: 'bloom',
    intended: 'y',
    level: 'strong',
  },
];
