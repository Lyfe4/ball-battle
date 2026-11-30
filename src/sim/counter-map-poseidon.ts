// Counter-map entries for Poseidon (ADR 0096): every pair of it with another ball, labelled from
// the full 500-seed `pnpm balance` run of ruleset 25 by the one rule (ADR 0073).
// Its pairs with Ra are in counter-map-ra.ts.
import type { CounterEntry } from './counter-map.ts';

/**
 * Every 3 s its wave carries its enemy to the far wall, which hurts (14); its own bump is light.
 * Balls that need their place on the court (the Spider's webs, the Hunter's snares) or answer only
 * bumps (Thorns) lose to it; heavy balls (the grown Titan) and head-on chargers beat it.
 */
export const POSEIDON_ENTRIES: readonly CounterEntry[] = [
  {
    x: 'poseidon',
    y: 'spider',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'poseidon',
    y: 'thorns',
    intended: 'x',
    level: 'strong',
  },
  {
    x: 'poseidon',
    y: 'bloom',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'poseidon',
    y: 'frost',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'poseidon',
    y: 'chrono',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'poseidon',
    y: 'hunter',
    intended: 'x',
    level: 'edge',
  },
  {
    x: 'poseidon',
    y: 'brawler',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'slime',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'kraken',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'battery',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'spartan',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'necromancer',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'vampire',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'tortoise',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'mirage',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'balloon',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'hex',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'banshee',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'inferno',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'sniper',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'hydra',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'storm',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'speedster',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'boomerang',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'archer',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'venom',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'berserker',
    intended: 'even',
  },
  {
    x: 'poseidon',
    y: 'bomber',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'poseidon',
    y: 'quake',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'poseidon',
    y: 'magnet',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'poseidon',
    y: 'ghost',
    intended: 'y',
    level: 'edge',
  },
  {
    x: 'poseidon',
    y: 'titan',
    intended: 'y',
    level: 'strong',
  },
  {
    x: 'poseidon',
    y: 'jouster',
    intended: 'y',
    level: 'strong',
  },
];
