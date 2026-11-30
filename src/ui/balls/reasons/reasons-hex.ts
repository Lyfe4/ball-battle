// Why each pair in src/sim/counter-map-hex.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const HEX_REASONS: Readonly<Record<string, string>> = {
  'hex|brawler': 'Each Hex bump curses the Brawler, but the Brawler bumps much harder.',
  'hex|speedster': 'The Hex’s curse bursts for 19 on the Speedster, more than a plain bump.',
  'hex|vampire': 'A Hex curse bursts for 10 on the Vampire, and one Vampire bump heals that back.',
  'hex|archer':
    'Archer arrows land from afar, and the Hex’s curse bursts for only 13 on the Archer.',
  'hex|storm':
    'The Storm’s lightning can be dodged and the Hex’s curse can’t, but lightning hits for 42.',
  'hex|frost': 'The Hex’s curse bursts for 22 on the big Frost, as much as a Frost bump.',
  'hex|thorns':
    'The Hex’s curse is no bump, so the Thorns’ spikes never answer it, and it bursts for 22.',
  'hex|venom': 'The Venom’s poison and the Hex’s curse both hurt after the bump.',
  'hex|berserker':
    'The Hex’s curse bursts for 24 on the big Berserker, and stores it just one rage.',
  'hex|sniper': 'The Hex’s curse bursts for 21 on the Sniper, and the Hex bumps it between shots.',
  'hex|quake': 'The Quake’s small shockwaves chip the Hex; the curse bursts for 19 now and then.',
  'hex|magnet': 'The Magnet pulls in the Hex’s cursing bumps, and its own hard bumps hit back.',
  'hex|ghost': 'A Ghost pass lays no Hex curse, and a burst while the Ghost is phased misses.',
  'hex|necromancer':
    'The Hex’s curse bursts for 19 on the Necromancer, more than a skull bite’s 11.',
  'hex|chrono': 'The Hex’s curse bursts for 17 on the Chrono, under the 20 it rewinds.',
  'hex|titan':
    'The Hex’s curse bursts for 21 on the Titan, which grows and bumps harder as it goes.',
  'hex|inferno': 'The Hex’s curse bursts for 20 on the Inferno, and the Inferno’s bump is light.',
  'hex|boomerang':
    'The boomerang can hit the Hex twice a throw; the curse bursts for 14 on the Boomerang.',
  'hex|bomber': 'The Hex’s curse and the Bomber’s blast each land one big hit now and then.',
  'hex|spartan':
    'The Hex’s curse bursts for only 12 on the Spartan, half that with its shield planted.',
  'hex|bloom': 'The Hex’s curse shuts the Bloom’s bud, but bursts for only 14 on it.',
  'hex|spider': 'The Hex’s curse bursts for 19 on the Spider, more than its webs nip back.',
};
