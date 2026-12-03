// Counter-map entries for every pair with the Boomerang, from the roster redesign's first group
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
export const RULES_OUT_BOOMERANG_ENTRIES: readonly CounterEntry[] = [
  pair('bloom', 'boomerang', 'y', 'strong'),
  pair('boomerang', 'bomber', 'even'),
  pair('boomerang', 'inferno', 'x', 'edge'),
  pair('brawler', 'boomerang', 'even'),
  pair('chrono', 'boomerang', 'y', 'edge'),
  pair('frost', 'boomerang', 'even'),
  pair('magnet', 'boomerang', 'x', 'strong'),
  pair('necromancer', 'boomerang', 'x', 'strong'),
  pair('speedster', 'boomerang', 'x', 'strong'),
  pair('thorns', 'boomerang', 'even'),
  pair('titan', 'boomerang', 'x', 'edge'),
  pair('venom', 'boomerang', 'even'),
];
