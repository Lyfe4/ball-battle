// Counter-map entries for the Kraken (ADR 0075): every pair of it with another ball, measured at
// 500 seeds in ruleset 22. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * Its tentacles rise where its enemy is heading, hold it almost still and crush it, more for a
 * bigger ball. A held ball loses its ability: the Vampire can't bump to heal (an edge since its
 * Thirst, ADR 0077), the Spider's anchored
 * enemy never bounces into a web, and the grown Titan takes four tentacles. Standing still to
 * squeeze makes it a target for heavy aimed hits (the Storm, Sniper and Spartan), and the phased
 * Ghost slips the grab.
 */
export const KRAKEN_ENTRIES: readonly CounterEntry[] = [
  pair('kraken', 'brawler', 'x', 'edge'),
  pair('kraken', 'speedster', 'y', 'edge'),
  pair('kraken', 'vampire', 'x', 'edge'),
  pair('kraken', 'archer', 'y', 'edge'),
  pair('kraken', 'storm', 'y', 'strong'),
  pair('kraken', 'frost', 'x', 'edge'),
  pair('kraken', 'thorns', 'x', 'edge'),
  pair('kraken', 'venom', 'even'),
  pair('kraken', 'berserker', 'even'),
  pair('kraken', 'sniper', 'y', 'strong'),
  pair('kraken', 'quake', 'even'),
  pair('kraken', 'magnet', 'even'),
  pair('kraken', 'ghost', 'y', 'strong'),
  pair('kraken', 'necromancer', 'x', 'edge'),
  pair('kraken', 'chrono', 'x', 'edge'),
  pair('kraken', 'titan', 'x', 'strong'),
  pair('kraken', 'inferno', 'x', 'edge'),
  pair('kraken', 'boomerang', 'y', 'edge'),
  pair('kraken', 'bomber', 'even'),
  pair('kraken', 'spartan', 'y', 'strong'),
  pair('kraken', 'bloom', 'even'),
  pair('kraken', 'hex', 'even'),
  pair('kraken', 'spider', 'x', 'strong'),
  pair('kraken', 'battery', 'even'),
  pair('kraken', 'slime', 'even'),
];
