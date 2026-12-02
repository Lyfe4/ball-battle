// Why each pair in src/sim/counter-map-ra.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const RA_REASONS: Readonly<Record<string, string>> = {
  'ra|bloom': 'The Bloom bumps seldom, so Ra charges; a 38 flare is most of the Bloom’s 52.',
  'ra|vampire':
    'The Vampire heals only by bumping, too seldom to stop Ra charging; a flare out-burns it.',
  'ra|frost': 'The Frost’s long, slow fights give Ra the quiet it needs to charge.',
  'ra|tortoise': 'The slow Tortoise bumps Ra seldom, and its shell takes only 3 off a 38 flare.',
  'ra|mirage':
    'The Mirage only bumps, leaving Ra alone to charge; the flare finds it, not its copy.',
  'ra|brawler': 'The Brawler only bumps; between bumps Ra charges, and a flare outweighs a bump.',
  'ra|berserker':
    'The Berserker’s rage takes time to build; Ra’s flare lands 38 from out of reach.',
  'ra|balloon': 'The floating Balloon drifts and bumps seldom, letting Ra charge.',
  'ra|magnet': 'The Magnet pulls Ra in, but its plain bumps come seldom enough for a flare.',
  'ra|ghost': 'A phased Ghost can’t hurt Ra, so Ra charges; the flare lands when it is solid.',
  'ra|slime': 'Ra’s flare hits both of the Slime’s halves at once.',
  'ra|hydra': 'Ra charges between the Hydra’s bumps; its flares grow heads, but land first.',
  'ra|banshee': 'The Banshee’s wail resets Ra’s charge, but its bump is light.',
  'ra|thorns': 'Thorns’ spikes punish Ra’s bumps, but a flare is no bump.',
  'ra|hex': 'The Hex’s curse resets Ra’s charge now and then; flares and curses trade evenly.',
  'ra|spartan': 'The Spartan’s shield halves Ra’s flare, and its spear comes once a rhythm.',
  'ra|hunter': 'The Hunter’s snares reset Ra’s charge, but it comes close and meets the flare.',
  'ra|speedster': 'The Speedster resets Ra’s charge often, but runs into the flare as often.',
  'ra|battery': 'The Battery stores a third of Ra’s flare and bumps it back: an even trade.',
  'ra|chrono': 'The Chrono rewinds Ra’s flare, and Ra charges between its bumps.',
  'ra|necromancer':
    'The Necromancer’s skulls reset Ra’s charge; a flare passes them by and hits it.',
  'ra|sniper': 'The Sniper’s shots reset Ra’s charge, but come slowly enough for some flares.',
  'ra|storm': 'The Storm’s strikes reset Ra’s charge; Ra’s flares reach it wherever it waits.',
  'ra|titan': 'The grown Titan bumps hard but seldom; its bumps and Ra’s flares trade evenly.',
  'ra|bomber': 'The Bomber’s blasts reset Ra’s charge; bombs and flares trade evenly.',
  'ra|venom': 'The Venom’s poison resets Ra’s charge, but only after a bump lands.',
  'ra|spider': 'The Spider’s webs nip Ra again and again, so its charge keeps starting over.',
  'ra|kraken': 'The Kraken’s grip ticks on Ra and keeps its charge from filling.',
  'ra|quake': 'The Quake’s shockwaves land on Ra over and over, resetting its charge.',
  'ra|jouster': 'The Jouster’s lance ends most fights before Ra’s first flare.',
  'ra|poseidon': 'Every wall Poseidon’s wave throws Ra into resets its charge before it can flare.',
  'ra|inferno': 'The Inferno’s burns tick on Ra and reset its charge, so it never flares.',
  'ra|boomerang': 'The Boomerang hits Ra from out of reach on every throw: Ra never charges.',
  'ra|archer': 'The Archer’s arrows reach Ra every second: its charge never fills.',
};
