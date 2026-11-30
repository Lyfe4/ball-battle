// Why each pair in src/sim/counter-map-kraken.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const KRAKEN_REASONS: Readonly<Record<string, string>> = {
  'kraken|brawler': 'The Brawler runs onto the Kraken’s tentacles with nothing to slip them.',
  'kraken|speedster':
    'The Speedster’s wall bounces change its line, so the Kraken’s tentacles often miss.',
  'kraken|vampire':
    'A held Vampire can’t bump to heal, and the Kraken’s crush only speeds it up after.',
  'kraken|archer': 'Archer arrows keep hitting the Kraken while it anchors to squeeze.',
  'kraken|storm': 'The Kraken stands still to squeeze, right under the Storm’s lightning.',
  'kraken|frost': 'The slow Frost is easy for the Kraken’s tentacles to wrap.',
  'kraken|thorns':
    'The Kraken’s tentacles crush without a bump, so the Thorns’ spikes never answer.',
  'kraken|venom': 'The Venom poisons with each bump while the Kraken’s tentacles crush.',
  'kraken|berserker': 'One Kraken crush is one hit, so it stores the Berserker only one rage.',
  'kraken|sniper': 'The anchored Kraken is a still target for the Sniper’s unled shot.',
  'kraken|quake': 'A held Quake makes few wall hits, but the Kraken’s grip is short.',
  'kraken|magnet': 'The Magnet’s pull and the Kraken’s grab each drag the other off its line.',
  'kraken|ghost': 'The phased Ghost slips the tentacles and hits the anchored Kraken as it passes.',
  'kraken|necromancer': 'The Kraken’s tentacles skip the skull and wrap the Necromancer itself.',
  'kraken|chrono': 'The Kraken’s crush of 12 is under the 20 the Chrono rewinds.',
  'kraken|titan': 'The Kraken wraps a grown Titan with four tentacles and crushes it for 24.',
  'kraken|inferno':
    'The slow Inferno is easy for the Kraken’s tentacles to wrap, and its bump is light.',
  'kraken|boomerang': 'The Boomerang’s throw hits the anchored Kraken going out and coming back.',
  'kraken|bomber': 'A Bomber held by the Kraken still drops its bombs where it stands.',
  'kraken|spartan':
    'The anchored Kraken takes the Spartan’s spear, and the shield halves the crush.',
  'kraken|bloom': 'The Kraken’s crush shuts the Bloom’s bud, but only once a grip.',
  'kraken|hex': 'The Hex’s curse and the Kraken’s crush each take a big bite.',
  'kraken|spider':
    'Anchored to squeeze, the Kraken bounces into fewer webs, and wraps the Spider like anyone.',
  'kraken|battery': 'The Kraken’s crush of 12 is too small for the Battery to store.',
  'kraken|slime': 'The Kraken’s tentacles wrap both Slime halves, and each half still bumps.',
};
