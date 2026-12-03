// Counter-map entries for every pair with the Berserker and the Vampire, from the roster redesign's first group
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
export const RULES_OUT_BERSERKER_VAMPIRE_ENTRIES: readonly CounterEntry[] = [
  pair('berserker', 'archer', 'x', 'edge'),
  pair('berserker', 'bloom', 'y', 'strong'),
  pair('berserker', 'bomber', 'even'),
  pair('berserker', 'boomerang', 'x', 'strong'),
  pair('berserker', 'frost', 'y', 'edge'),
  pair('berserker', 'inferno', 'x', 'strong'),
  pair('berserker', 'necromancer', 'x', 'edge'),
  pair('berserker', 'speedster', 'even'),
  pair('berserker', 'venom', 'x', 'strong'),
  pair('brawler', 'berserker', 'even'),
  pair('chrono', 'berserker', 'even'),
  pair('magnet', 'berserker', 'even'),
  pair('sniper', 'berserker', 'even'),
  pair('thorns', 'berserker', 'x', 'edge'),
  pair('titan', 'berserker', 'even'),
  pair('vampire', 'berserker', 'x', 'strong'),
  pair('archer', 'vampire', 'x', 'edge'),
  pair('brawler', 'vampire', 'even'),
  pair('frost', 'vampire', 'y', 'edge'),
  pair('magnet', 'vampire', 'even'),
  pair('necromancer', 'vampire', 'even'),
  pair('sniper', 'vampire', 'even'),
  pair('thorns', 'vampire', 'y', 'edge'),
  pair('vampire', 'bloom', 'x', 'edge'),
  pair('vampire', 'bomber', 'y', 'strong'),
  pair('vampire', 'boomerang', 'even'),
  pair('vampire', 'chrono', 'x', 'edge'),
  pair('vampire', 'inferno', 'x', 'edge'),
  pair('vampire', 'speedster', 'x', 'edge'),
  pair('vampire', 'titan', 'x', 'edge'),
  pair('vampire', 'venom', 'x', 'edge'),
];
