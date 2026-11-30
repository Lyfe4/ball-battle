// Counter-map entries for batch 4: the Chrono, Titan and Inferno (ADR 0034), one per pair with every
// earlier ball and each other. The map is in counter-map.ts; its checks in scripts/counter-map.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * Each counter was measured before it was kept (ADR 0034). The Chrono's rewind undoes the last
 * half second, so it undoes a single big hit (a stacked rush, a strike, a shot) and little of a
 * drip: what a Vampire drank and poison still on it are not rewound. The Titan's growing body
 * meets its enemy more often and shrugs light balls off, so light hitters lose the trade; spikes
 * and fire get more of it. The Inferno's fire burns what lingers or crosses it, phased or not, and
 * burns skulls up; a fast ball outruns it and a ranged one never crosses it.
 * Every pair with the Storm, Quake, Berserker, Vampire, Archer, Sniper or Boomerang moved to the
 * counter-map-rules-out-*.ts files with ADR 0045, which removed the interaction rules, and every
 * other pair with the Chrono, Guardian, Ghost, Bloom or Venom to counter-map-hit-kinds-*.ts with
 * the redesign's second group.
 */
export const BATCH_FOUR_ENTRIES: readonly CounterEntry[] = [
  // The Chrono.
  // The Titan.
  {
    x: 'brawler',
    y: 'titan',
    intended: 'even',
  },
  {
    x: 'titan',
    y: 'speedster',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'titan',
    y: 'frost',
    intended: 'even',
  },
  {
    x: 'thorns',
    y: 'titan',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'titan',
    y: 'magnet',
    intended: 'even',
  },
  {
    x: 'titan',
    y: 'necromancer',
    intended: 'even',
  },
  // The Inferno.
  {
    x: 'brawler',
    y: 'inferno',
    intended: 'even',
  },
  {
    x: 'speedster',
    y: 'inferno',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'inferno',
    y: 'frost',
    intended: 'even',
  },
  {
    x: 'inferno',
    y: 'thorns',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'magnet',
    y: 'inferno',
    intended: 'even',
  },
  {
    x: 'inferno',
    y: 'necromancer',
    intended: 'x',
    level: 'edge',
  },
  // The three with each other.
  {
    x: 'inferno',
    y: 'titan',
    intended: 'even',
  },
];
