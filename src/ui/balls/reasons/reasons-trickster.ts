// Why each pair in src/sim/counter-map-trickster.ts leans as it does (ADR 0098, 0105): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const TRICKSTER_REASONS: Readonly<Record<string, string>> = {
  'trickster|sniper':
    'The Sniper relies on heavy shots; the Trickster’s full ring turns one, all 22, onto it.',
  'trickster|spartan':
    'The Trickster turns the Spartan’s 28 spear onto the Spartan, over half its 45 health.',
  'trickster|storm':
    'A full Trickster ring turns the Storm’s 42 lightning strike onto the Storm itself.',
  'trickster|necromancer':
    'Each full ring, the Trickster turns a skull’s 11 bite back onto the Necromancer.',
  'trickster|archer':
    'The Trickster turns one 11 arrow a ring, but the Archer shoots one every 1.8 s.',
  'trickster|boomerang':
    'The Trickster turns one 7 boomerang a ring; the Boomerang throws again every 2.2 s.',
  'trickster|tortoise':
    'The Tortoise only bumps, so the Trickster turns nothing; its shell takes 3 a bump.',
  'trickster|battery':
    'The Battery only bumps, so the Trickster turns nothing, and bumps are never stored.',
  'trickster|berserker':
    'The Berserker’s rage comes out in bumps, which the Trickster never turns.',
  'trickster|magnet':
    'The Magnet’s pull is no hit, so the Trickster turns nothing; both bump for 25.',
  'trickster|mirage':
    'The Mirage only bumps, so the Trickster turns nothing; they bump for 25 and 23.5.',
  'trickster|speedster':
    'The Trickster turns the Speedster’s stored hit, up to 10, back onto the Speedster.',
  'trickster|hunter':
    'The Trickster can turn only the Hunter’s 2 snare bite; the Hunter fights by bumping.',
  'trickster|chrono':
    'The Chrono rewinds no bumps and the Trickster turns none: the two only bump.',
  'trickster|inferno':
    'The Trickster turns one 3 burn a ring, and the Inferno’s fire burns again 0.2 s later.',
  'trickster|slime':
    'The Slime only bumps, so the Trickster turns nothing, and both bump for about 25.',
  'trickster|balloon':
    'The Balloon only bumps, so the Trickster turns nothing, and bumps land on it whole.',
  'trickster|vampire':
    'The Vampire only bumps, which the Trickster never turns, and heals 95% of each one.',
  'trickster|titan':
    'Nothing to turn: the Titan only bumps, growing harder as the Trickster bumps it for 25.',
  'trickster|brawler': 'Neither turns anything: the Brawler only bumps, 26 to the Trickster’s 25.',
  'trickster|bomber':
    'The Trickster turns a 28 bomb blast onto the Bomber, whose own bump is only 11.',
  'trickster|ghost':
    'The Trickster turns the Ghost’s 12 pass-through hit, but the phased Ghost takes none.',
  'trickster|venom':
    'The Trickster turns one 5 poison hit a ring; the Venom’s next bump poisons again.',
  'trickster|mole':
    'The Trickster turns the Mole’s 12 burst back onto the Mole, which has only 59 health.',
  'trickster|spider':
    'The Trickster turns one 3 web nip a ring, and the Spider’s web still slows it.',
  'trickster|bloom':
    'The Bloom only bumps, which the Trickster never turns, and it regrows between them.',
  'trickster|jouster':
    'The Jouster’s lance is a bump, which the Trickster never turns: 33 head-on.',
  'trickster|banshee':
    'Nothing blocks the Banshee’s wail, so the Trickster’s ring never turns its 33.',
  'trickster|poseidon':
    'The Trickster turns a wave’s 14 wall hit onto Poseidon, whose own bump is only 7.',
  'trickster|hex': 'A full Trickster ring turns the Hex’s curse burst, 18, back onto the Hex.',
  'trickster|kraken':
    'A full Trickster ring turns the Kraken’s 12 crush back onto the Kraken instead.',
  'trickster|frost':
    'The Frost only bumps, which the Trickster never turns, and each bump slows it.',
  'trickster|quake':
    'The Trickster turns one 7 shockwave a ring, and the Quake makes one at every wall.',
  'trickster|ra': 'When Ra flares into a full ring, the Trickster turns all 38 back onto Ra’s 57.',
  'trickster|hydra':
    'Each Trickster bump of 10 or more grows the Hydra a head, and the Hydra only bumps.',
  'trickster|golem':
    'The Golem only bumps, which the Trickster never turns, and its stone dulls a 25 bump.',
  'trickster|thorns':
    'The Trickster turns one spike back onto the Thorns a ring; other bumps still meet spikes.',
};
