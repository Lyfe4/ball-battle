// Why each pair in src/sim/counter-map-battery.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const BATTERY_REASONS: Readonly<Record<string, string>> = {
  'battery|brawler': 'The Brawler only bumps, and the Battery stores no bumps.',
  'battery|speedster': 'The Speedster’s rush adds at most 10, too small for the Battery to store.',
  'battery|vampire': 'The Vampire heals most of each bump, and the Battery stores none of them.',
  'battery|archer':
    'Archer arrows are too small for the Battery to store, and the Battery closes in fast.',
  'battery|storm':
    'The Battery stores a third of each Storm strike, then adds it to its next bump.',
  'battery|frost': 'Every Frost bump slows the Battery, the fastest ball, right down.',
  'battery|thorns':
    'The Battery’s hard bumps, stored charge and all, hurt it back on the Thorns’ spikes.',
  'battery|venom':
    'The Venom’s poison ticks are too small to store, and they wear the Battery down.',
  'battery|berserker': 'The Berserker’s rage comes out in bumps, which the Battery never stores.',
  'battery|sniper':
    'The Sniper’s shots are never stored, so the Battery fights it as a plain ball.',
  'battery|quake': 'The Quake’s shockwaves hit for 7, too small for the Battery to store.',
  'battery|ghost': 'The phased Ghost slips the Battery’s bumps and hits it for 12 as it passes.',
  'battery|necromancer':
    'The Necromancer’s skull bites are too small to store; the Battery bumps through.',
  'battery|chrono': 'The Chrono never rewinds bumps, and the Battery hits only by bumps.',
  'battery|titan': 'Grown, the Titan bumps harder than the Battery and barely turns when hit.',
  'battery|inferno':
    'The Inferno’s burns are too small to store, and the fast Battery often outruns the trail.',
  'battery|boomerang': 'The Boomerang’s throw is a shot, which the Battery never stores.',
  'battery|bomber':
    'The Battery stores a third of each Bomber blast, then adds it to its next bump.',
  'battery|spartan':
    'The Spartan’s spear is a shot the Battery never stores, and the shield halves its bumps.',
  'battery|bloom': 'The Bloom has no big hit for the Battery to store, and regrows between bumps.',
  'battery|hex':
    'The Battery stores a third of each Hex curse burst, then adds it to its next bump.',
  'battery|magnet': 'The Magnet’s pull steers the Battery into bumps, and bumps are never stored.',
  'battery|spider': 'The fast Battery bounces off the most walls, and each Spider web slows it.',
};
