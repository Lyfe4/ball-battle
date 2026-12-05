// Why each pair in src/sim/counter-map-scorpion.ts leans as it does (ADR 0098, 0105): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const SCORPION_REASONS: Readonly<Record<string, string>> = {
  'scorpion|hydra': 'A Scorpion sting of 8 is under the 10 it takes to grow the Hydra a head.',
  'scorpion|battery':
    'The Battery stores none of a sting of 8, so its bumps on the Scorpion carry nothing extra.',
  'scorpion|golem':
    'The Scorpion’s stings of 8 land whole: the Golem’s stone breaks only hits over 18.',
  'scorpion|chrono':
    'The Chrono rewinds only a knockout hit, so the Scorpion’s stings of 8 stay landed.',
  'scorpion|hunter':
    'The Hunter’s snares rarely hold the Scorpion, so its bumps must come through the tail.',
  'scorpion|trickster':
    'The Trickster turns a sting back on the Scorpion each time its ring fills; the rest land.',
  'scorpion|brawler':
    'The Brawler must close in to hurt, and the Scorpion’s tail stings it as it comes.',
  'scorpion|mirage':
    'The Scorpion’s tail stings the Mirage itself: its copy draws only shots and lightning.',
  'scorpion|balloon':
    'The Scorpion’s sting is no shot or area hit, so it lands on the Balloon as it is.',
  'scorpion|thorns':
    'A sting isn’t a bump, so the Thorns’ spikes send nothing back to the Scorpion.',
  'scorpion|magnet':
    'A sting is no shot and sets off no pull: the Magnet must bump past the Scorpion’s tail.',
  'scorpion|ra':
    'Each sting is a hit that starts Ra’s charge again, so it flares less at the Scorpion.',
  'scorpion|spider':
    'The Spider’s web nips of 3 and light bump of 18 add up slower than the Scorpion’s stings.',
  'scorpion|vampire':
    'The Vampire’s bumps heal back about what the Scorpion’s stings take from it.',
  'scorpion|frost':
    'The Frost’s 83 health soaks the stings, and its bumps slow the Scorpion right down.',
  'scorpion|ghost':
    'Phased, the Ghost slips past the Scorpion’s tail and hits as it goes; solid, it is stung.',
  'scorpion|slime':
    'The split Slime sends two halves in, and the Scorpion’s tail stings only one at a time.',
  'scorpion|speedster':
    'The Speedster’s bounces add up to 10 to a bump; the Scorpion’s tail adds a sting of 8.',
  'scorpion|venom':
    'The Venom’s poison takes about what the Scorpion’s stings do, and ticks on through flings.',
  'scorpion|titan':
    'The Titan’s bumps grow as it does, while the Scorpion’s tail stings it from the start.',
  'scorpion|berserker':
    'Each sting builds the Berserker’s rage, and its next bump lets it out on the Scorpion.',
  'scorpion|necromancer':
    'The Scorpion’s tail stings the Necromancer but never its skull, which bites freely.',
  'scorpion|hex':
    'The Hex’s curses take about what the Scorpion’s stings do; a curse is 17 at once.',
  'scorpion|storm':
    'One Storm lightning strike takes about what all the Scorpion’s stings take in a fight.',
  'scorpion|jouster':
    'The Scorpion’s tail flings some Jouster charges off, but a head-on lance hits triple.',
  'scorpion|spartan':
    'The Spartan’s shield halves the Scorpion’s stings, but it has only 45 health to give.',
  'scorpion|tortoise':
    'The Tortoise’s shell takes 3 off each sting, yet its bumps must pass the Scorpion’s tail.',
  'scorpion|sniper':
    'The Sniper’s heavy shots cross the court; the Scorpion’s tail stings only its bump of 9.',
  'scorpion|bloom':
    'Each sting flings the Bloom off, and it regrows while the Scorpion’s tail cocks again.',
  'scorpion|mole': 'The Mole tunnels under the Scorpion’s tail and bursts up beside it for 12.',
  'scorpion|boomerang':
    'The Boomerang’s boomerang hits out and back; the Scorpion’s tail stings only its bump.',
  'scorpion|bomber':
    'The Scorpion runs into the Bomber’s bombs, and a bomb is nothing its tail can sting.',
  'scorpion|banshee':
    'The Banshee’s wail hits all around it, with no need to close in on the Scorpion’s tail.',
  'scorpion|kraken':
    'The anchored Kraken stops closing in as it holds the Scorpion, so the tail rarely stings.',
  'scorpion|pirate':
    'The Pirate fires as the Scorpion comes alongside, a shot the tail can’t stop.',
  'scorpion|inferno':
    'The Inferno’s fire burns the Scorpion 3 at a time, and fire is nothing its tail can sting.',
  'scorpion|poseidon':
    'Poseidon’s waves dash the Scorpion into the wall for 14; its tail can’t sting a wave.',
  'scorpion|archer':
    'The Archer’s arrows cross the court; it seldom comes within the Scorpion’s tail’s reach.',
  'scorpion|quake':
    'The Quake’s wall hits send shockwaves of 7 at the Scorpion, area hits its tail can’t stop.',
};
