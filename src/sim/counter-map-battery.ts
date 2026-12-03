// Counter-map entries for the Battery, every pair of it with another ball (ADR 0056), measured at
// 500 seeds in ruleset 16.
import type { CounterEntry } from './counter-map.ts';
import { pair } from './counter-pair.ts';

/**
 * The Battery stores part of every big strike, blast or burst and lets it out on its next bump, so
 * it beats the balls built on one big hit (the Storm, Bomber and Hex). Against everyone else it is a
 * fast, hard bumper: Thorns' spikes punish its bumps, and the Frost's and the Spider's slows take
 * away the speed it fights with.
 */
export const BATTERY_ENTRIES: readonly CounterEntry[] = [
  pair('battery', 'brawler', 'even'),
  pair('battery', 'speedster', 'even'),
  pair('battery', 'vampire', 'y', 'edge'),
  pair('battery', 'archer', 'even'),
  pair('battery', 'storm', 'x', 'strong'),
  pair('battery', 'frost', 'y', 'strong'),
  pair('battery', 'thorns', 'y', 'strong'),
  pair('battery', 'venom', 'y', 'edge'),
  pair('battery', 'berserker', 'even'),
  pair('battery', 'sniper', 'even'),
  pair('battery', 'quake', 'even'),
  pair('battery', 'ghost', 'y', 'edge'),
  pair('battery', 'necromancer', 'even'),
  pair('battery', 'chrono', 'even'),
  pair('battery', 'titan', 'y', 'edge'),
  pair('battery', 'inferno', 'even'),
  pair('battery', 'boomerang', 'even'),
  pair('battery', 'bomber', 'x', 'strong'),
  pair('battery', 'spartan', 'even'),
  pair('battery', 'bloom', 'y', 'edge'),
  pair('battery', 'hex', 'x', 'strong'),
  pair('battery', 'magnet', 'even'),
  pair('battery', 'spider', 'y', 'edge'),
];
