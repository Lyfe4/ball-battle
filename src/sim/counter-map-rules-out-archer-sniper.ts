// Counter-map entries for every pair with the Archer and the Sniper, from the roster redesign's first group
// (ADR 0045): the Storm, Quake, Berserker, Vampire, Archer, Sniper and Boomerang, each pair in the
// file of the first of its balls in that order. The map is in counter-map.ts; its checks in
// scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * The three interaction rules are gone (ADR 0045), so every edge here comes from what one ball does
 * the same way to any ball: lightning and shockwaves strike an area, arrows, shots and boomerangs hit
 * from range, lifesteal drinks most of what its bumps deal, and rage grows with every hit taken.
 */
export const RULES_OUT_ARCHER_SNIPER_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'archer',
    y: 'bloom',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'archer',
    y: 'bomber',
    intended: 'even',
  },
  {
    x: 'archer',
    y: 'boomerang',
    intended: 'even',
  },
  {
    x: 'archer',
    y: 'chrono',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'archer',
    y: 'inferno',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'archer',
    y: 'sniper',
    intended: 'even',
  },
  {
    x: 'archer',
    y: 'thorns',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'brawler',
    y: 'archer',
    intended: 'even',
  },
  {
    x: 'frost',
    y: 'archer',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'magnet',
    y: 'archer',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'necromancer',
    y: 'archer',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'speedster',
    y: 'archer',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'titan',
    y: 'archer',
    intended: 'even',
  },
  {
    x: 'venom',
    y: 'archer',
    intended: 'even',
  },
  {
    x: 'brawler',
    y: 'sniper',
    intended: 'even',
  },
  {
    x: 'chrono',
    y: 'sniper',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'inferno',
    y: 'sniper',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'magnet',
    y: 'sniper',
    intended: 'even',
  },
  {
    x: 'necromancer',
    y: 'sniper',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'sniper',
    y: 'bloom',
    intended: 'even',
  },
  {
    x: 'sniper',
    y: 'bomber',
    intended: 'even',
  },
  {
    x: 'sniper',
    y: 'boomerang',
    intended: 'even',
  },
  {
    x: 'sniper',
    y: 'frost',
    intended: 'even',
  },
  {
    x: 'sniper',
    y: 'thorns',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'sniper',
    y: 'venom',
    intended: 'even',
  },
  {
    x: 'speedster',
    y: 'sniper',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'titan',
    y: 'sniper',
    intended: 'even',
  },
];
