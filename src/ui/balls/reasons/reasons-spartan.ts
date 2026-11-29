// Why each pair in src/sim/counter-map-spartan.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const SPARTAN_REASONS: Readonly<Record<string, string>> = {
  'spartan|brawler':
    'The Spartan’s shield halves the Brawler’s hard bumps; in the open they land whole.',
  'spartan|speedster':
    'The Spartan’s shield halves the Speedster’s rushes, but the spear rarely catches it.',
  'spartan|vampire': 'The Spartan’s shield halves the Vampire’s bumps, so it heals half as much.',
  'spartan|archer':
    'The Spartan’s shield halves the Archer’s arrows while planted; the rest land whole.',
  'spartan|storm':
    'The planted Spartan is too slow to leave the Storm’s circle, and half a strike is 21.',
  'spartan|frost':
    'The Spartan’s shield halves the Frost’s bumps, and the slow Frost is easy for the spear.',
  'spartan|thorns':
    'The Spartan’s spear never meets the spikes, and its shield halves the Thorns’ bumps.',
  'spartan|venom': 'The Spartan’s shield halves the Venom’s poison, but only while it is planted.',
  'spartan|berserker': 'Half of a raging Berserker bump is still a big one for the Spartan.',
  'spartan|sniper': 'Planted, the Spartan is too slow to leave the Sniper’s 0.2 s lock.',
  'spartan|quake':
    'The Spartan’s shield halves the Quake’s shockwaves, but only while it is planted.',
  'spartan|magnet': 'The Magnet pulls the Spartan into bumps, halved or whole.',
  'spartan|necromancer':
    'The Spartan’s shield halves skull bites, and its spear clears the Necromancer’s skull.',
  'spartan|chrono': 'The Spartan’s spear hits for 28, a big hit the Chrono rewinds.',
  'spartan|titan':
    'The Spartan’s shield halves the Titan’s bumps, and the grown Titan can’t dodge the spear.',
  'spartan|inferno': 'The Spartan’s shield cuts each Inferno burn to 1, and the spear hits for 28.',
  'spartan|boomerang':
    'The Spartan’s shield halves the Boomerang’s throw, but only while it is planted.',
  'spartan|bomber':
    'A Bomber blast halves on the planted shield, but the slow Spartan walks into bombs.',
  'spartan|bloom':
    'The Spartan’s spear shuts the Bloom’s bud, and its shield halves the Bloom’s bumps.',
};
