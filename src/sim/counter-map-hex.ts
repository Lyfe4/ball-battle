// Counter-map entries for the Hex (ADR 0049): every pair of it with another ball. The map is in
// counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * The Hex's bump curses, and 3 s later the mark bursts for over a quarter of the cursed ball's full
 * health. A big ball takes a big burst, so it beats the sturdy balls (and the Inferno, whose light
 * bumps barely hurt back), and loses to the frail ones that take a small burst and heal or halve
 * it, and to the Ghost, which can't be cursed while phased.
 */
export const HEX_ENTRIES: readonly CounterEntry[] = [
  pair('hex', 'brawler', 'even'),
  pair('hex', 'speedster', 'x', 'strong'),
  pair('hex', 'vampire', 'y', 'strong'),
  pair('hex', 'archer', 'y', 'edge'),
  pair('hex', 'storm', 'even'),
  pair('hex', 'frost', 'x', 'strong'),
  pair('hex', 'thorns', 'x', 'strong'),
  pair('hex', 'venom', 'even'),
  pair('hex', 'berserker', 'x', 'strong'),
  pair('hex', 'sniper', 'x', 'edge'),
  pair('hex', 'quake', 'even'),
  pair('hex', 'magnet', 'even'),
  pair('hex', 'ghost', 'y', 'strong'),
  pair('hex', 'necromancer', 'x', 'edge'),
  pair('hex', 'chrono', 'even'),
  pair('hex', 'titan', 'even'),
  pair('hex', 'inferno', 'x', 'edge'),
  pair('hex', 'boomerang', 'even'),
  pair('hex', 'bomber', 'even'),
  pair('hex', 'spartan', 'y', 'edge'),
  pair('hex', 'bloom', 'even'),
  pair('hex', 'spider', 'x', 'edge'),
];
