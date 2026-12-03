// Counter-map entries for the Slime (ADR 0060): every pair of it with another ball, measured at 500
// seeds in ruleset 19. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * At half health the Slime splits into two small, quick slimes, and the enemy must finish both. So
 * it beats the balls that win with one aimed hit at a time (an arrow, a heavy shot only ever
 * finishes one half), and loses to the balls that gain from two bodies: the Spider's webs catch
 * both halves, and the Vampire drinks from two.
 */
export const SLIME_ENTRIES: readonly CounterEntry[] = [
  pair('slime', 'brawler', 'even'),
  pair('slime', 'speedster', 'x', 'edge'),
  pair('slime', 'vampire', 'y', 'edge'),
  pair('slime', 'archer', 'x', 'edge'),
  pair('slime', 'storm', 'even'),
  pair('slime', 'frost', 'y', 'edge'),
  pair('slime', 'thorns', 'even'),
  pair('slime', 'venom', 'y', 'edge'),
  pair('slime', 'berserker', 'even'),
  pair('slime', 'sniper', 'x', 'strong'),
  pair('slime', 'quake', 'even'),
  pair('slime', 'magnet', 'even'),
  pair('slime', 'ghost', 'y', 'edge'),
  pair('slime', 'necromancer', 'even'),
  pair('slime', 'chrono', 'even'),
  pair('slime', 'titan', 'even'),
  pair('slime', 'inferno', 'even'),
  pair('slime', 'boomerang', 'even'),
  pair('slime', 'bomber', 'even'),
  pair('slime', 'spartan', 'x', 'edge'),
  pair('slime', 'bloom', 'y', 'edge'),
  pair('slime', 'hex', 'x', 'edge'),
  pair('slime', 'spider', 'y', 'edge'),
  pair('slime', 'battery', 'even'),
];
