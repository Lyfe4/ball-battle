// Counter-map entries for every pair with the Berserker and the Vampire, from the roster redesign's first group
// (ADR 0045): the Storm, Quake, Berserker, Vampire, Archer, Sniper and Boomerang, each pair in the
// file of the first of its balls in that order. The map is in counter-map.ts; its checks in
// scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * The three interaction rules are gone (ADR 0045), so every edge here comes from what one ball does
 * the same way to any ball: lightning and shockwaves strike an area, arrows, shots and boomerangs hit
 * from range, lifesteal drinks most of what its bumps deal, and rage grows with every hit taken.
 */
export const RULES_OUT_BERSERKER_VAMPIRE_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'berserker',
    y: 'archer',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'berserker',
    y: 'bloom',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'berserker',
    y: 'bomber',
    intended: 'even',
  },
  {
    x: 'berserker',
    y: 'boomerang',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'berserker',
    y: 'frost',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'berserker',
    y: 'inferno',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'berserker',
    y: 'necromancer',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'berserker',
    y: 'speedster',
    intended: 'even',
  },
  {
    x: 'berserker',
    y: 'venom',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'brawler',
    y: 'berserker',
    intended: 'even',
  },
  {
    x: 'chrono',
    y: 'berserker',
    intended: 'even',
  },
  {
    x: 'magnet',
    y: 'berserker',
    intended: 'even',
  },
  {
    x: 'sniper',
    y: 'berserker',
    intended: 'even',
  },
  {
    x: 'thorns',
    y: 'berserker',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'titan',
    y: 'berserker',
    intended: 'even',
  },
  {
    x: 'vampire',
    y: 'berserker',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'archer',
    y: 'vampire',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'brawler',
    y: 'vampire',
    intended: 'even',
  },
  {
    x: 'frost',
    y: 'vampire',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'magnet',
    y: 'vampire',
    intended: 'even',
  },
  {
    x: 'necromancer',
    y: 'vampire',
    intended: 'even',
  },
  {
    x: 'sniper',
    y: 'vampire',
    intended: 'even',
  },
  {
    x: 'thorns',
    y: 'vampire',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'vampire',
    y: 'bloom',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'vampire',
    y: 'bomber',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'vampire',
    y: 'boomerang',
    intended: 'even',
  },
  {
    x: 'vampire',
    y: 'chrono',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'vampire',
    y: 'inferno',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'vampire',
    y: 'speedster',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'vampire',
    y: 'titan',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'vampire',
    y: 'venom',
    intended: 'x',
    level: 'edge',
  },
];
