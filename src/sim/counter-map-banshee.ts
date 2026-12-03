// Counter-map entries for the Banshee (ADR 0075): every pair of it with another ball, measured at
// 500 seeds in ruleset 22. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * Its wail hits all around it and nothing blocks it. So it beats the balls whose defence is not
 * being touched (the phased Ghost); it edges the frail Vampire, which heals only from bumps (since
 * ruleset 23 each wail sends it in fast, ADR 0077); and loses to the Chrono, which rewinds one big
 * hit, to shooters outside its ring and to the grown Titan.
 */
export const BANSHEE_ENTRIES: readonly CounterEntry[] = [
  pair('banshee', 'brawler', 'even'),
  pair('banshee', 'speedster', 'even'),
  pair('banshee', 'vampire', 'x', 'edge'),
  pair('banshee', 'archer', 'y', 'strong'),
  pair('banshee', 'storm', 'even'),
  pair('banshee', 'frost', 'even'),
  pair('banshee', 'thorns', 'even'),
  pair('banshee', 'venom', 'even'),
  pair('banshee', 'berserker', 'y', 'edge'),
  pair('banshee', 'sniper', 'y', 'edge'),
  pair('banshee', 'quake', 'even'),
  pair('banshee', 'magnet', 'even'),
  pair('banshee', 'ghost', 'x', 'strong'),
  pair('banshee', 'necromancer', 'even'),
  pair('banshee', 'chrono', 'y', 'strong'),
  pair('banshee', 'titan', 'y', 'strong'),
  pair('banshee', 'inferno', 'even'),
  pair('banshee', 'boomerang', 'y', 'edge'),
  pair('banshee', 'bomber', 'even'),
  pair('banshee', 'spartan', 'even'),
  pair('banshee', 'bloom', 'even'),
  pair('banshee', 'hex', 'even'),
  pair('banshee', 'spider', 'x', 'edge'),
  pair('banshee', 'battery', 'even'),
  pair('banshee', 'slime', 'y', 'edge'),
  pair('banshee', 'kraken', 'even'),
];
