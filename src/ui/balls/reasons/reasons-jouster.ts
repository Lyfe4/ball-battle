// Why each pair in src/sim/counter-map-jouster.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const JOUSTER_REASONS: Readonly<Record<string, string>> = {
  'jouster|brawler': 'The Jouster’s head-on lance hits for 33, more than the Brawler’s 26.',
  'jouster|speedster': 'The Speedster’s wall bounces turn many Jouster charges into glances.',
  'jouster|vampire': 'One head-on Jouster lance takes 33 of the Vampire’s 37 health.',
  'jouster|archer':
    'The Jouster’s charge closes on the Archer fast, and the Archer’s bump is weak.',
  'jouster|storm':
    'Lightning hits the Jouster as it charges, and a lance hits the Storm back hard.',
  'jouster|frost': 'The Frost slows the Jouster, but its charges still run straight.',
  'jouster|thorns': 'A head-on Jouster lance sends 12 back off the Thorns’ spikes.',
  'jouster|venom':
    'The Venom’s poison works between the Jouster’s charges, and glancing bumps are light.',
  'jouster|berserker': 'A Jouster lance stores the Berserker just one rage, like any other hit.',
  'jouster|sniper': 'The Sniper’s shots hit the Jouster from afar, and a lance hits back up close.',
  'jouster|quake':
    'Quake shockwaves chip the Jouster at walls, and the bouncing Quake makes lances glance.',
  'jouster|magnet': 'The Magnet’s pull lines the Jouster up head-on for its lance.',
  'jouster|ghost': 'The Jouster’s lance passes through the phased Ghost like any bump.',
  'jouster|necromancer': 'The Necromancer’s skull gets in the way of the Jouster’s charges.',
  'jouster|chrono':
    'A Jouster lance is a bump, which the Chrono never rewinds, and the Chrono bumps for 22.',
  'jouster|titan': 'The grown Titan is a big target for the Jouster’s lance, and bumps back hard.',
  'jouster|inferno': 'The Jouster’s charges cross the Inferno’s fire, and a lance hits back hard.',
  'jouster|boomerang':
    'The Jouster’s charge closes on the Boomerang fast, and the Boomerang’s bump is light.',
  'jouster|bomber': 'The Jouster’s charges run through the Bomber’s bombs, and a lance hits back.',
  'jouster|spartan': 'The Spartan’s shield halves a lance, and the spear hits the Jouster back.',
  'jouster|bloom': 'Each head-on Jouster lance hits for 33, far more than the Bloom regrows.',
  'jouster|hex': 'The Hex’s curse and the Jouster’s lance each take a big bite.',
  'jouster|spider':
    'The Spider’s webs slow the Jouster at the walls, but its charges run straight.',
  'jouster|battery': 'A Jouster lance is a bump, which the Battery never stores.',
  'jouster|slime': 'The Slime’s small halves turn most Jouster charges into glancing scratches.',
  'jouster|balloon': 'A Jouster lance is a bump, so it lands on the Balloon as it is.',
  'jouster|banshee': 'Two head-on Jouster lances are more than the Banshee’s 56 health.',
  'jouster|kraken': 'The Jouster charges head-on into the Kraken while it anchors to squeeze.',
  'jouster|mirage':
    'The Jouster charges the real Mirage, never its copy, and the Mirage bumps hard.',
};
