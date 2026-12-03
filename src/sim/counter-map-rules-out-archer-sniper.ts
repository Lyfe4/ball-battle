// Counter-map entries for every pair with the Archer and the Sniper, from the roster redesign's first group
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
export const RULES_OUT_ARCHER_SNIPER_ENTRIES: readonly CounterEntry[] = [
  pair('archer', 'bloom', 'x', 'strong'),
  pair('archer', 'bomber', 'even'),
  pair('archer', 'boomerang', 'even'),
  pair('archer', 'chrono', 'x', 'edge'),
  pair('archer', 'inferno', 'x', 'edge'),
  pair('archer', 'sniper', 'even'),
  pair('archer', 'thorns', 'x', 'edge'),
  pair('brawler', 'archer', 'even'),
  pair('frost', 'archer', 'y', 'edge'),
  pair('magnet', 'archer', 'x', 'strong'),
  pair('necromancer', 'archer', 'x', 'strong'),
  pair('speedster', 'archer', 'x', 'strong'),
  pair('titan', 'archer', 'even'),
  pair('venom', 'archer', 'even'),
  pair('brawler', 'sniper', 'even'),
  pair('chrono', 'sniper', 'x', 'edge'),
  pair('inferno', 'sniper', 'y', 'edge'),
  pair('magnet', 'sniper', 'even'),
  pair('necromancer', 'sniper', 'x', 'edge'),
  pair('sniper', 'bloom', 'even'),
  pair('sniper', 'bomber', 'even'),
  pair('sniper', 'boomerang', 'even'),
  pair('sniper', 'frost', 'even'),
  pair('sniper', 'thorns', 'x', 'strong'),
  pair('sniper', 'venom', 'even'),
  pair('speedster', 'sniper', 'x', 'strong'),
  pair('titan', 'sniper', 'even'),
];
