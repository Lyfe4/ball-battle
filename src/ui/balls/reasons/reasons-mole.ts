// Why each pair in src/sim/counter-map-mole.ts leans as it does (ADR 0098, 0105): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const MOLE_REASONS: Readonly<Record<string, string>> = {
  'mole|poseidon':
    'Poseidon’s waves fling the Mole far off, room to tunnel back and burst; its bump is 7.',
  'mole|ra': 'The Mole bursts up beside Ra every 5 s, so Ra’s 5.5 s charge seldom fills to flare.',
  'mole|spider':
    'Webs slow the Mole, but its burst needs no speed: it tunnels to the Spider anyway.',
  'mole|kraken':
    'Tentacles never grab the Mole under ground, and its bursts reach the Kraken anywhere.',
  'mole|hunter':
    'The Mole runs at prey speed, so the Hunter’s bump lands plain; its 12 burst comes on top.',
  'mole|necromancer':
    'The Mole tunnels past the skull straight to the Necromancer, whose own bump is a light 14.',
  'mole|brawler':
    'The Brawler’s 26 bump outhits the Mole’s 16; a 12 burst every 5 s makes up the gap.',
  'mole|battery':
    'The Mole’s 12 burst is too small for the Battery to store, but its 23.5 bump hits harder.',
  'mole|vampire':
    'The Mole’s bursts take 12 of the Vampire’s 37, but its bumps heal back about as much.',
  'mole|boomerang':
    'Boomerangs fly over the Mole under ground, but hit it both ways once it is up.',
  'mole|frost':
    'The Frost slows the Mole, yet its bursts still land; the Frost’s 83 health takes them.',
  'mole|hex': 'The Hex’s curse takes 16 of the Mole’s 59; a 12 burst every 5 s pays it back.',
  'mole|thorns':
    'The Thorns’ spikes return the Mole’s bumps but never its bursts; 80 health holds.',
  'mole|spartan':
    'The Spartan’s shield halves many bursts, and its 28 spear hits the Mole once it is up.',
  'mole|mirage':
    'The Mole tunnels to the real Mirage, never its copy; its 23.5 bump hits back harder.',
  'mole|balloon':
    'The Mole’s burst is no area hit, so it lands whole on the Balloon; its 24 bump answers.',
  'mole|inferno':
    'The Mole tunnels through the Inferno’s fire at a third, but up top it burns whole.',
  'mole|storm':
    'The Storm’s lightning lands at a third on the Mole under ground; a strike up top costs 42.',
  'mole|chrono':
    'A burst that would finish the Chrono gets rewound, and its 22 bump outhits the Mole’s 16.',
  'mole|archer':
    'Arrows fly over the Mole under ground but hit it up top; the frail Archer takes bursts.',
  'mole|tortoise':
    'The Tortoise’s shell takes 3 off every burst, and its 21 bump outhits the Mole’s 16.',
  'mole|venom':
    'Poison keeps ticking on the Mole under ground; the Venom’s own bump is a light 10.',
  'mole|sniper':
    'Sniper shots fly over the Mole under ground, but one up top costs it 22 of its 59.',
  'mole|magnet':
    'The Magnet pulls the Mole into its 25 bump, and the Mole bursts up beside it every 5 s.',
  'mole|speedster':
    'The fast Speedster often slips the Mole’s burst; a burst that lands costs it 12 of its 70.',
  'mole|bloom':
    'Each burst makes the Bloom wait 2 s to regrow, but it regrows between the Mole’s bursts.',
  'mole|bomber': 'The Mole tunnels under the Bomber’s bombs, but a blast up top costs it 28.',
  'mole|hydra': 'Each burst grows the Hydra a head, so the Mole’s 12 comes back as harder bites.',
  'mole|slime':
    'The Mole’s bursts reach one Slime half at a time, and the Slime’s 76 health soaks them.',
  'mole|berserker':
    'The Berserker’s 88 health outlasts the Mole’s bursts, and each burst stores it a rage.',
  'mole|titan':
    'The Titan’s 78 health soaks the Mole’s bursts as it grows, and grown bumps land hard.',
  'mole|jouster':
    'A head-on Jouster lance takes 33 of the Mole’s 59; fights end before it tunnels twice.',
  'mole|ghost':
    'A phased Ghost slips the burst, and its spectral hit lands on the Mole under ground.',
  'mole|quake':
    'The Mole bursts up beside the Quake, right where its wide shockwaves go off at the walls.',
  'mole|banshee':
    'The Banshee’s 33 wail lands whole under ground, and bursting up brings the Mole in reach.',
};
