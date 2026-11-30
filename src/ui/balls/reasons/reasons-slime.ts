// Why each pair in src/sim/counter-map-slime.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const SLIME_REASONS: Readonly<Record<string, string>> = {
  'slime|brawler': 'The Brawler’s hard bumps split the Slime, then knock out each half fast.',
  'slime|speedster': 'The Slime’s halves are 20% faster, and the Speedster must finish two bodies.',
  'slime|vampire': 'Two Slime halves give the Vampire more bumps to heal from.',
  'slime|archer':
    'An Archer arrow can finish one Slime half at most, and the other is already on it.',
  'slime|storm': 'A Storm strike hits one Slime half, and the halves rarely stand together.',
  'slime|frost':
    'The Frost’s slow takes away the Slime halves’ extra speed, and the Frost has more health.',
  'slime|thorns': 'Two Slime halves meet the Thorns’ spikes twice as often, for less each time.',
  'slime|venom':
    'The Venom’s poison ticks on each Slime half it bumps, and two halves mean more bumps.',
  'slime|berserker': 'Two Slime halves hit the Berserker often, and every hit builds its rage.',
  'slime|sniper':
    'One Sniper shot finishes a Slime half at most, and the other closes in while it reloads.',
  'slime|quake': 'The Quake’s shockwaves catch both Slime halves, but each for little.',
  'slime|magnet': 'The Slime never hits from range, so the Magnet pulls only on its timer.',
  'slime|ghost':
    'The phased Ghost hits each Slime half it passes through, and no half can touch it.',
  'slime|necromancer': 'The skull chases one Slime half while the other bumps the Necromancer.',
  'slime|chrono': 'The Slime only bumps, so the Chrono’s rewind never acts.',
  'slime|titan': 'The Titan grows and bumps harder, but must catch two small Slime halves.',
  'slime|inferno': 'The Inferno’s fire burns one Slime half at a time.',
  'slime|boomerang':
    'The Boomerang’s throw can hit both Slime halves on its way back, but rarely does.',
  'slime|bomber': 'A Bomber blast can catch both Slime halves, but they rarely bunch.',
  'slime|spartan': 'The spear finishes one Slime half, while the other bumps the frail Spartan.',
  'slime|bloom': 'The Slime halves’ lighter bumps leave gaps the Bloom regrows in.',
  'slime|hex': 'Once the Slime splits, a Hex curse lands on one half, and the other bumps free.',
  'slime|spider':
    'Both Slime halves bounce off walls, and every Spider web slows the one it catches.',
  'slime|battery': 'The Slime only bumps, so the Battery never stores anything.',
};
