// Counter-map entries for every pair with the Storm and the Quake, from the roster redesign's first group
// (ADR 0045): the Storm, Quake, Berserker, Vampire, Archer, Sniper and Boomerang, each pair in the
// file of the first of its balls in that order. The map is in counter-map.ts; its checks in
// scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * The three interaction rules are gone (ADR 0045), so every edge here comes from what one ball does
 * the same way to any ball: lightning and shockwaves strike an area, arrows, shots and boomerangs hit
 * from range, lifesteal drinks most of what its bumps deal, and rage grows with every hit taken.
 */
export const RULES_OUT_STORM_QUAKE_ENTRIES: readonly CounterEntry[] = [
  pair('archer', 'storm', 'even'),
  pair('berserker', 'storm', 'even'),
  pair('brawler', 'storm', 'even'),
  pair('chrono', 'storm', 'x', 'strong'),
  pair('magnet', 'storm', 'even'),
  pair('necromancer', 'storm', 'even'),
  pair('speedster', 'storm', 'x', 'edge'),
  pair('storm', 'bloom', 'even'),
  pair('storm', 'bomber', 'even'),
  pair('storm', 'boomerang', 'even'),
  pair('storm', 'frost', 'even'),
  pair('storm', 'inferno', 'even'),
  pair('storm', 'quake', 'even'),
  pair('storm', 'sniper', 'even'),
  pair('storm', 'thorns', 'x', 'edge'),
  pair('storm', 'vampire', 'x', 'strong'),
  pair('titan', 'storm', 'even'),
  pair('venom', 'storm', 'even'),
  pair('archer', 'quake', 'even'),
  pair('brawler', 'quake', 'even'),
  pair('chrono', 'quake', 'y', 'strong'),
  pair('frost', 'quake', 'even'),
  pair('inferno', 'quake', 'y', 'edge'),
  pair('magnet', 'quake', 'even'),
  pair('quake', 'berserker', 'y', 'edge'),
  pair('quake', 'bloom', 'x', 'edge'),
  pair('quake', 'bomber', 'even'),
  pair('quake', 'boomerang', 'even'),
  pair('quake', 'necromancer', 'x', 'strong'),
  pair('quake', 'sniper', 'even'),
  pair('quake', 'speedster', 'x', 'edge'),
  pair('quake', 'thorns', 'even'),
  pair('quake', 'vampire', 'even'),
  pair('quake', 'venom', 'even'),
  pair('titan', 'quake', 'even'),
];
