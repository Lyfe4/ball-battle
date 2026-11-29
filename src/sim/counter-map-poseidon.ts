// Counter-map entries for Poseidon (ADR 0095): every pair of it with another ball, labelled from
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
    reason: 'Poseidon’s wave carries the Spider off its webs and into the wall.',
  },
  {
    x: 'poseidon',
    y: 'thorns',
    intended: 'x',
    level: 'strong',
    reason: 'Almost all of Poseidon’s damage is the wall, and Thorns’ spikes answer only bumps.',
  },
  {
    x: 'poseidon',
    y: 'bloom',
    intended: 'x',
    level: 'edge',
    reason: 'Every crash Poseidon causes pauses the Bloom’s regrowth; it rarely opens.',
  },
  {
    x: 'poseidon',
    y: 'frost',
    intended: 'x',
    level: 'edge',
    reason: 'The slow Frost can’t get out of Poseidon’s wave, and its slowing bumps come seldom.',
  },
  {
    x: 'poseidon',
    y: 'chrono',
    intended: 'x',
    level: 'edge',
    reason: 'Each of Poseidon’s crashes is small, under what the Chrono rewinds.',
  },
  {
    x: 'poseidon',
    y: 'hunter',
    intended: 'x',
    level: 'edge',
    reason: 'Poseidon’s wave carries the Hunter away from its snares and into the wall.',
  },
  {
    x: 'poseidon',
    y: 'brawler',
    intended: 'even',
    reason: 'The Brawler’s bumps hit harder, Poseidon’s walls more often.',
  },
  {
    x: 'poseidon',
    y: 'slime',
    intended: 'even',
    reason: 'Poseidon’s wave carries both of the Slime’s halves, but each crash is small.',
  },
  {
    x: 'poseidon',
    y: 'kraken',
    intended: 'even',
    reason: 'The Kraken is carried like any ball, and its crush ticks on Poseidon.',
  },
  {
    x: 'poseidon',
    y: 'battery',
    intended: 'even',
    reason: 'Poseidon’s crashes stay under what the Battery stores; bump for crash, even.',
  },
  {
    x: 'poseidon',
    y: 'spartan',
    intended: 'even',
    reason: 'The Spartan halves a crash, but Poseidon’s wave drags it off its plant.',
  },
  {
    x: 'poseidon',
    y: 'necromancer',
    intended: 'even',
    reason: 'The Necromancer’s skulls keep hitting while Poseidon’s wave carries it.',
  },
  {
    x: 'poseidon',
    y: 'vampire',
    intended: 'even',
    reason: 'The Vampire heals from bumps, and Poseidon’s damage is the wall.',
  },
  {
    x: 'poseidon',
    y: 'tortoise',
    intended: 'even',
    reason: 'The Tortoise’s shell takes 3 off a crash, but Poseidon’s wave carries it.',
  },
  {
    x: 'poseidon',
    y: 'mirage',
    intended: 'even',
    reason: 'Poseidon’s wave carries the Mirage itself, not its copy.',
  },
  {
    x: 'poseidon',
    y: 'balloon',
    intended: 'even',
    reason: 'The floating Balloon drifts on Poseidon’s wave like any ball.',
  },
  {
    x: 'poseidon',
    y: 'hex',
    intended: 'even',
    reason: 'The Hex’s curse and Poseidon’s waves trade evenly.',
  },
  {
    x: 'poseidon',
    y: 'banshee',
    intended: 'even',
    reason: 'The Banshee’s wail lands whole and Poseidon’s wall lands steady.',
  },
  {
    x: 'poseidon',
    y: 'inferno',
    intended: 'even',
    reason: 'The Inferno leaves fire wherever Poseidon’s wave throws it.',
  },
  {
    x: 'poseidon',
    y: 'sniper',
    intended: 'even',
    reason: 'The Sniper shoots from afar but Poseidon’s wave carries it to the wall.',
  },
  {
    x: 'poseidon',
    y: 'hydra',
    intended: 'even',
    reason: 'Poseidon’s 14 crash grows a Hydra head, but the wave still carries it.',
  },
  {
    x: 'poseidon',
    y: 'storm',
    intended: 'even',
    reason: 'The Storm’s strikes and Poseidon’s crashes trade evenly.',
  },
  {
    x: 'poseidon',
    y: 'speedster',
    intended: 'even',
    reason: 'The Speedster crosses Poseidon’s wave quickly but crashes all the same.',
  },
  {
    x: 'poseidon',
    y: 'boomerang',
    intended: 'even',
    reason: 'The Boomerang hits from afar, and Poseidon’s wave still carries it.',
  },
  {
    x: 'poseidon',
    y: 'archer',
    intended: 'even',
    reason: 'The Archer shoots from afar, and Poseidon’s wave still carries it.',
  },
  {
    x: 'poseidon',
    y: 'venom',
    intended: 'even',
    reason: 'The Venom’s poison adds up while Poseidon’s light bump does little.',
  },
  {
    x: 'poseidon',
    y: 'berserker',
    intended: 'even',
    reason: 'Every crash Poseidon causes feeds the Berserker’s rage.',
  },
  {
    x: 'poseidon',
    y: 'bomber',
    intended: 'y',
    level: 'edge',
    reason: 'The Bomber’s bombs wait where Poseidon’s wave throws it back across the court.',
  },
  {
    x: 'poseidon',
    y: 'quake',
    intended: 'y',
    level: 'edge',
    reason: 'Poseidon’s wave throws the Quake into walls, and every wall it hits is a shockwave.',
  },
  {
    x: 'poseidon',
    y: 'magnet',
    intended: 'y',
    level: 'edge',
    reason: 'The Magnet pulls Poseidon in against its own wave.',
  },
  {
    x: 'poseidon',
    y: 'ghost',
    intended: 'y',
    level: 'edge',
    reason: 'The phased Ghost isn’t carried by Poseidon’s wave, and its spectral hits land.',
  },
  {
    x: 'poseidon',
    y: 'titan',
    intended: 'y',
    level: 'strong',
    reason: 'The grown Titan barely moves in Poseidon’s wave and bumps hard.',
  },
  {
    x: 'poseidon',
    y: 'jouster',
    intended: 'y',
    level: 'strong',
    reason: 'The Jouster’s lance meets Poseidon head-on before the waves add up.',
  },
];
