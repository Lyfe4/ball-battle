// Why each pair in src/sim/counter-map-banshee.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const BANSHEE_REASONS: Readonly<Record<string, string>> = {
  'banshee|brawler': 'The Banshee wails from afar, and the Brawler’s heavy bumps answer up close.',
  'banshee|speedster':
    'The Speedster builds its rush on the walls, often outside the Banshee’s wail.',
  'banshee|vampire':
    'The Banshee’s wail hits the Vampire with no bump to heal from, though it speeds it up.',
  'banshee|archer': 'The Archer’s arrows reach the Banshee from beyond the wail’s ring.',
  'banshee|storm': 'The Storm’s lightning and the Banshee’s wail both hit from afar.',
  'banshee|frost':
    'The Frost’s big health takes the Banshee’s wails, and its bumps slow the Banshee.',
  'banshee|thorns':
    'The Banshee’s wail never touches the Thorns’ spikes, and the Thorns’ big health takes it.',
  'banshee|venom': 'The Venom’s poison ticks after each bump; the Banshee’s wail needs no bump.',
  'banshee|berserker':
    'Every wail builds the Berserker’s rage, and its next bump lets it out on the Banshee.',
  'banshee|sniper': 'The Sniper’s heavy shot reaches the Banshee from beyond the wail’s ring.',
  'banshee|quake': 'The Banshee’s wail and the Quake’s shockwaves both hit all around.',
  'banshee|magnet': 'The Magnet pulls the Banshee close, right into the wail’s ring.',
  'banshee|ghost': 'The Ghost phases through bumps, but the Banshee’s wail goes through phasing.',
  'banshee|necromancer':
    'The Necromancer’s skulls bite the Banshee; the wail skips the skulls and hits their owner.',
  'banshee|chrono': 'The Chrono rewinds a wail every 10 s and bumps for 22 to the Banshee’s 4.',
  'banshee|titan': 'The Titan grows and bumps ever harder, and the Banshee’s own bump is weak.',
  'banshee|inferno': 'The Inferno’s fire and the Banshee’s wail both hurt without a bump.',
  'banshee|boomerang':
    'The Boomerang’s throw can hit the Banshee twice, from beyond the wail’s ring.',
  'banshee|bomber': 'The Bomber’s blasts and the Banshee’s wails both hit hard from afar.',
  'banshee|spartan':
    'The Banshee’s wail skips the Spartan’s shield, and the spear still lands on the Banshee.',
  'banshee|bloom': 'Each Banshee wail shuts the Bloom’s bud, but wails come only every 2.8 s.',
  'banshee|hex': 'The Hex’s curse bursts for 15 on the Banshee; each wail hits the Hex for 33.',
  'banshee|spider':
    'The Banshee’s wail needs no wall or bump, so the Spider’s webs barely slow it.',
  'banshee|battery': 'Nothing blocks the Banshee’s wail, so the Battery stores none of it.',
  'banshee|slime':
    'The Slime bumps for 24 to the Banshee’s 4, and splits into two bumpers at half health.',
  'banshee|kraken': 'The Banshee’s wail still reaches the Kraken while it anchors to squeeze.',
};
