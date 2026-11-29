// Counter-map entries for every pair with the Storm and the Quake, from the roster redesign's first group
// (ADR 0045): the Storm, Quake, Berserker, Vampire, Archer, Sniper and Boomerang, each pair in the
// file of the first of its balls in that order. The map is in counter-map.ts; its checks in
// scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * The three interaction rules are gone (ADR 0045), so every edge here comes from what one ball does
 * the same way to any ball: lightning and shockwaves strike an area, arrows, shots and boomerangs hit
 * from range, lifesteal drinks most of what its bumps deal, and rage grows with every hit taken.
 */
export const RULES_OUT_STORM_QUAKE_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'archer',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'berserker',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'brawler',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'chrono',
    y: 'storm',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'magnet',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'necromancer',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'speedster',
    y: 'storm',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'storm',
    y: 'bloom',
    intended: 'even',
  },
  {
    x: 'storm',
    y: 'bomber',
    intended: 'even',
  },
  {
    x: 'storm',
    y: 'boomerang',
    intended: 'even',
  },
  {
    x: 'storm',
    y: 'frost',
    intended: 'even',
  },
  {
    x: 'storm',
    y: 'inferno',
    intended: 'even',
  },
  {
    x: 'storm',
    y: 'quake',
    intended: 'even',
  },
  {
    x: 'storm',
    y: 'sniper',
    intended: 'even',
  },
  {
    x: 'storm',
    y: 'thorns',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'storm',
    y: 'vampire',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'titan',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'venom',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'archer',
    y: 'quake',
    intended: 'even',
  },
  {
    x: 'brawler',
    y: 'quake',
    intended: 'even',
  },
  {
    x: 'chrono',
    y: 'quake',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'frost',
    y: 'quake',
    intended: 'even',
  },
  {
    x: 'inferno',
    y: 'quake',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'magnet',
    y: 'quake',
    intended: 'even',
  },
  {
    x: 'quake',
    y: 'berserker',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'quake',
    y: 'bloom',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'quake',
    y: 'bomber',
    intended: 'even',
  },
  {
    x: 'quake',
    y: 'boomerang',
    intended: 'even',
  },
  {
    x: 'quake',
    y: 'necromancer',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'quake',
    y: 'sniper',
    intended: 'even',
  },
  {
    x: 'quake',
    y: 'speedster',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'quake',
    y: 'thorns',
    intended: 'even',
  },
  {
    x: 'quake',
    y: 'vampire',
    intended: 'even',
  },
  {
    x: 'quake',
    y: 'venom',
    intended: 'even',
  },
  {
    x: 'titan',
    y: 'quake',
    intended: 'even',
  },
];
