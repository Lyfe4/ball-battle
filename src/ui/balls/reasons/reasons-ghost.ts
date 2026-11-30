// Why each pair in src/sim/counter-map-ghost.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const GHOST_REASONS: Readonly<Record<string, string>> = {
  'ghost|brawler':
    'The phased Ghost slips the Brawler’s bumps and hits for 12; solid, they trade bumps.',
  'ghost|speedster':
    'The phased Ghost slips the Speedster’s rush and hits it for 12 on every fast pass through.',
  'ghost|vampire':
    'The Ghost’s pass hits the Vampire with no bump to heal from, only a burst of speed.',
  'archer|ghost': 'The Archer’s arrows fly through the phased Ghost and land while it is solid.',
  'storm|ghost': 'Storm lightning that falls on the phased Ghost misses; the rest lands whole.',
  'ghost|frost': 'The Frost’s bumps miss the phased Ghost; solid, the Ghost is slowed like anyone.',
  'ghost|thorns':
    'The Ghost’s pass is no bump, so the Thorns’ spikes skip it, but its solid bumps meet them.',
  'ghost|venom': 'The Venom’s poison ticks miss the phased Ghost, and the Venom’s bump is light.',
  'ghost|berserker':
    'Each Ghost pass stores the Berserker a rage, and its big health takes the hits.',
  'sniper|ghost': 'A Sniper shot flies through the phased Ghost; most arrive while it is solid.',
  'quake|ghost': 'The Quake’s shockwaves miss the phased Ghost and land while it is solid.',
  'ghost|magnet':
    'The Magnet pulls the Ghost in, phased or not; a phased Ghost hits as it passes through.',
  'ghost|necromancer':
    'The Necromancer’s skulls pass through the phased Ghost and bite it while solid.',
  'chrono|ghost':
    'The Ghost’s pass hits for 12, too small to rewind, and the Chrono’s bumps pass through it.',
  'ghost|titan': 'The Titan’s growing bumps miss the phased Ghost about a third of the time.',
  'ghost|inferno': 'The Inferno’s fire misses the phased Ghost and burns it while solid.',
  'boomerang|ghost':
    'The Boomerang’s throw flies through the phased Ghost and hits it while solid.',
  'ghost|bomber': 'The Ghost phases only 1.2 s in every 4, so most Bomber blasts catch it solid.',
  'spartan|ghost':
    'The Spartan’s shield halves the Ghost’s hits, and phasing slips the spear now and then.',
  'ghost|bloom':
    'The fight with the phasing Ghost stops and starts, and the Bloom regrows in the gaps.',
};
