// Why each pair in src/sim/counter-map-balloon.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const BALLOON_REASONS: Readonly<Record<string, string>> = {
  'balloon|brawler':
    'The Balloon and the Brawler just trade heavy bumps; there’s nothing to float over.',
  'balloon|speedster':
    'The Balloon bumps for 24; the Speedster’s bounces build its bump that high, and often.',
  'balloon|vampire': 'Every bump heals the Vampire, and bumps are all the Balloon has.',
  'balloon|archer': 'Every Archer arrow hits the Balloon for 140%, from across the court.',
  'balloon|storm':
    'The Storm’s lightning lands at 55% on the Balloon, and the Storm’s own bump is light.',
  'balloon|frost': 'The Frost’s bumps slow the Balloon, and floating does nothing against bumps.',
  'balloon|thorns': 'Each of the Balloon’s heavy bumps hurts it back on the Thorns’ spikes.',
  'balloon|venom': 'The Venom’s poison lands whole on the Balloon: only area hits float under it.',
  'balloon|berserker':
    'The Balloon’s bumps hit harder, but each one feeds the Berserker’s rage for its next bump.',
  'balloon|sniper': 'The Sniper’s heavy shot hits the Balloon for 140%, one every 2 s.',
  'balloon|quake':
    'The Quake’s shockwaves pass under the Balloon at 55%, and the Quake’s bump is light.',
  'balloon|magnet': 'The Magnet pulls the Balloon into bumps, and both bump about as hard.',
  'balloon|ghost':
    'The phased Ghost slips the Balloon’s bumps and hits it for 12 as it passes through.',
  'balloon|necromancer':
    'The Necromancer’s skulls bite the Balloon whole: only area hits float under it.',
  'balloon|chrono': 'The Chrono never rewinds bumps, and bumps are all the Balloon has.',
  'balloon|titan':
    'The Titan grows and bumps harder as it goes; the Balloon’s float does nothing to bumps.',
  'balloon|inferno': 'The Inferno’s fire burns the Balloon at 55%, and the Inferno’s bump is weak.',
  'balloon|boomerang':
    'The Boomerang’s throw hits the Balloon for 140%, going out and again coming back.',
  'balloon|bomber':
    'The Bomber’s blasts land at 55% on the Balloon, and the Bomber’s bump is light.',
  'balloon|spartan':
    'The Spartan’s spear is a shot, which hits the Balloon harder, and the shield halves bumps.',
  'balloon|bloom':
    'The Bloom regrows whenever the Balloon leaves it alone for 2 s; the Balloon only bumps.',
  'balloon|hex':
    'The Hex’s curse takes 27% of the Balloon’s full health, so its big health doesn’t help.',
  'balloon|spider':
    'The Spider’s webs slow the Balloon on the walls, and the Balloon bumps harder.',
  'balloon|battery':
    'The Battery stores no bumps, so it meets the Balloon as a plain bumper with less health.',
  'balloon|slime': 'The Balloon’s heavy bumps split the Slime, and each half bumps back for 85%.',
  'balloon|banshee':
    'The wail skips the Balloon’s float, but the Banshee bumps for 4 to the Balloon’s 24.',
  'balloon|kraken': 'The Kraken’s crush isn’t an area hit, so it lands whole on the Balloon.',
};
