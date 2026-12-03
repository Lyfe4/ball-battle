// Counter-map entries for the Balloon (ADR 0075): every pair of it with another ball, measured at
// 500 seeds in ruleset 22. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * It floats: fire, bombs, shockwaves and lightning land at half, but every shot hits it harder. So
 * it beats the balls that win through the court (the Inferno, Bomber, Storm and Quake) and loses
 * to the shooters (the Archer, Sniper and Boomerang). Bumps, curses and heals meet it as anyone.
 */
export const BALLOON_ENTRIES: readonly CounterEntry[] = [
  pair('balloon', 'brawler', 'even'),
  pair('balloon', 'speedster', 'even'),
  pair('balloon', 'vampire', 'y', 'edge'),
  pair('balloon', 'archer', 'y', 'strong'),
  pair('balloon', 'storm', 'x', 'strong'),
  pair('balloon', 'frost', 'even'),
  pair('balloon', 'thorns', 'y', 'edge'),
  pair('balloon', 'venom', 'even'),
  pair('balloon', 'berserker', 'even'),
  pair('balloon', 'sniper', 'y', 'strong'),
  pair('balloon', 'quake', 'x', 'strong'),
  pair('balloon', 'magnet', 'even'),
  pair('balloon', 'ghost', 'even'),
  pair('balloon', 'necromancer', 'even'),
  pair('balloon', 'chrono', 'even'),
  pair('balloon', 'titan', 'even'),
  pair('balloon', 'inferno', 'x', 'strong'),
  pair('balloon', 'boomerang', 'y', 'strong'),
  pair('balloon', 'bomber', 'x', 'strong'),
  pair('balloon', 'spartan', 'y', 'edge'),
  pair('balloon', 'bloom', 'y', 'edge'),
  pair('balloon', 'hex', 'y', 'edge'),
  pair('balloon', 'spider', 'even'),
  pair('balloon', 'battery', 'x', 'edge'),
  pair('balloon', 'slime', 'even'),
  pair('balloon', 'banshee', 'x', 'edge'),
  pair('balloon', 'kraken', 'y', 'edge'),
];
