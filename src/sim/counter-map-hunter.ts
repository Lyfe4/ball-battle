// Counter-map entries for the Hunter (ADR 0091): every pair of it with another ball, labelled from
// the full 500-seed `pnpm balance` run of ruleset 24 by the one rule (ADR 0073).
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * Its bump lands harder the slower its prey is moving and softer on fast prey; its snares hold a
 * ball that runs into one. Slow prey (the Frost, the shielded Spartan) takes its hardest bumps;
 * fast prey (the Speedster, the charging Jouster) takes its softest.
 */
export const HUNTER_ENTRIES: readonly CounterEntry[] = [
  pair('hunter', 'brawler', 'even'),
  pair('hunter', 'speedster', 'y', 'strong'),
  pair('hunter', 'vampire', 'even'),
  pair('hunter', 'archer', 'y', 'edge'),
  pair('hunter', 'storm', 'even'),
  pair('hunter', 'frost', 'x', 'strong'),
  pair('hunter', 'thorns', 'even'),
  pair('hunter', 'venom', 'even'),
  pair('hunter', 'berserker', 'even'),
  pair('hunter', 'sniper', 'even'),
  pair('hunter', 'quake', 'even'),
  pair('hunter', 'magnet', 'even'),
  pair('hunter', 'ghost', 'even'),
  pair('hunter', 'necromancer', 'even'),
  pair('hunter', 'chrono', 'even'),
  pair('hunter', 'titan', 'even'),
  pair('hunter', 'inferno', 'even'),
  pair('hunter', 'boomerang', 'even'),
  pair('hunter', 'bomber', 'y', 'edge'),
  pair('hunter', 'spartan', 'x', 'strong'),
  pair('hunter', 'bloom', 'even'),
  pair('hunter', 'hex', 'y', 'edge'),
  pair('hunter', 'spider', 'y', 'edge'),
  pair('hunter', 'battery', 'y', 'edge'),
  pair('hunter', 'slime', 'y', 'edge'),
  pair('hunter', 'balloon', 'even'),
  pair('hunter', 'banshee', 'y', 'edge'),
  pair('hunter', 'kraken', 'y', 'edge'),
  pair('hunter', 'mirage', 'even'),
  pair('hunter', 'jouster', 'y', 'strong'),
  pair('hunter', 'tortoise', 'x', 'strong'),
];
