// Counter-map entries for the Spider (ADR 0049): every pair of it with another ball. The map is in
// counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * The Spider webs every wall it bounces off; a ball that bounces off a web is slowed and nipped.
 * The slow is the decider, so it beats the balls whose ability feeds on speed or walls, and the
 * Slime, whose two halves both bounce into webs. A web that catches is used up (ADR 0060), so a
 * ball that keeps coming back to one wall (the Chrono) is even. It loses to the balls a slow costs nothing
 * (the Archer's arrows, the Boomerang, the Bomber's blasts, the Spartan's spear behind its shield).
 */
export const SPIDER_ENTRIES: readonly CounterEntry[] = [
  pair('spider', 'brawler', 'even'),
  pair('spider', 'speedster', 'x', 'strong'),
  pair('spider', 'vampire', 'even'),
  pair('spider', 'archer', 'y', 'strong'),
  pair('spider', 'storm', 'even'),
  pair('spider', 'frost', 'even'),
  pair('spider', 'thorns', 'even'),
  pair('spider', 'venom', 'even'),
  pair('spider', 'berserker', 'y', 'edge'),
  pair('spider', 'sniper', 'even'),
  pair('spider', 'quake', 'even'),
  pair('spider', 'magnet', 'even'),
  pair('spider', 'ghost', 'even'),
  pair('spider', 'necromancer', 'even'),
  pair('spider', 'chrono', 'x', 'edge'),
  pair('spider', 'titan', 'even'),
  pair('spider', 'inferno', 'even'),
  pair('spider', 'boomerang', 'y', 'edge'),
  pair('spider', 'bomber', 'y', 'strong'),
  pair('spider', 'spartan', 'y', 'edge'),
  pair('spider', 'bloom', 'even'),
];
