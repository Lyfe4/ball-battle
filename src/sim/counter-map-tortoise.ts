// Counter-map entries for the Tortoise (ADR 0091): every pair of it with another ball, labelled from
// the full 500-seed `pnpm balance` run of ruleset 24 by the one rule (ADR 0073). Its pair with the
// Hunter is in counter-map-hunter.ts.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * Its shell takes 3 off every hit, at most half: balls that win by many small hits lose half of each (the Venom's poison, the Boomerang's two-way throws, the Speedster's many bumps, the Necromancer's bites, the Quake's shockwaves, the Inferno's burns). Big single hits barely notice it; the wail skips it; a slow plain bumper is what the Frost slows and the Bloom outlasts.
 */
export const TORTOISE_ENTRIES: readonly CounterEntry[] = [
  pair('tortoise', 'brawler', 'even'),
  pair('tortoise', 'speedster', 'x', 'strong'),
  pair('tortoise', 'vampire', 'even'),
  pair('tortoise', 'archer', 'even'),
  pair('tortoise', 'storm', 'even'),
  pair('tortoise', 'frost', 'y', 'strong'),
  pair('tortoise', 'thorns', 'even'),
  pair('tortoise', 'venom', 'x', 'strong'),
  pair('tortoise', 'berserker', 'even'),
  pair('tortoise', 'sniper', 'even'),
  pair('tortoise', 'quake', 'x', 'edge'),
  pair('tortoise', 'magnet', 'even'),
  pair('tortoise', 'ghost', 'even'),
  pair('tortoise', 'necromancer', 'x', 'strong'),
  pair('tortoise', 'chrono', 'even'),
  pair('tortoise', 'titan', 'y', 'edge'),
  pair('tortoise', 'inferno', 'x', 'edge'),
  pair('tortoise', 'boomerang', 'x', 'strong'),
  pair('tortoise', 'bomber', 'y', 'edge'),
  pair('tortoise', 'spartan', 'even'),
  pair('tortoise', 'bloom', 'y', 'strong'),
  pair('tortoise', 'hex', 'even'),
  pair('tortoise', 'spider', 'even'),
  pair('tortoise', 'battery', 'even'),
  pair('tortoise', 'slime', 'even'),
  pair('tortoise', 'balloon', 'even'),
  pair('tortoise', 'banshee', 'y', 'strong'),
  pair('tortoise', 'kraken', 'y', 'edge'),
  pair('tortoise', 'mirage', 'even'),
  pair('tortoise', 'jouster', 'even'),
];
