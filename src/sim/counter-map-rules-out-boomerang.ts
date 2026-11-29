// Counter-map entries for every pair with the Boomerang, from the roster redesign's first group
// (ADR 0045): the Storm, Quake, Berserker, Vampire, Archer, Sniper and Boomerang, each pair in the
// file of the first of its balls in that order. The map is in counter-map.ts; its checks in
// scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * The three interaction rules are gone (ADR 0045), so every edge here comes from what one ball does
 * the same way to any ball: lightning and shockwaves strike an area, arrows, shots and boomerangs hit
 * from range, lifesteal drinks most of what its bumps deal, and rage grows with every hit taken.
 */
export const RULES_OUT_BOOMERANG_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'bloom',
    y: 'boomerang',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'boomerang',
    y: 'bomber',
    intended: 'even',
  },
  {
    x: 'boomerang',
    y: 'inferno',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'brawler',
    y: 'boomerang',
    intended: 'even',
  },
  {
    x: 'chrono',
    y: 'boomerang',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'frost',
    y: 'boomerang',
    intended: 'even',
  },
  {
    x: 'magnet',
    y: 'boomerang',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'necromancer',
    y: 'boomerang',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'speedster',
    y: 'boomerang',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'thorns',
    y: 'boomerang',
    intended: 'even',
  },
  {
    x: 'titan',
    y: 'boomerang',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'venom',
    y: 'boomerang',
    intended: 'even',
  },
];
