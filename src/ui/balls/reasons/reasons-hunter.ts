// Why each pair in src/sim/counter-map-hunter.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const HUNTER_REASONS: Readonly<Record<string, string>> = {
  'hunter|brawler':
    'The Brawler’s 26 bump meets the Hunter’s 24.5 at the same speed: plain against plain.',
  'hunter|speedster':
    'The Speedster is too fast to hit hard: the Hunter’s bump lands at three quarters.',
  'hunter|vampire': 'The Hunter’s snares hold the Vampire, but its bumps heal back what they cost.',
  'hunter|archer':
    'The Archer keeps away, and the Hunter’s snares rarely catch a ball that stays away.',
  'hunter|storm':
    'The Storm’s strikes catch a snaring Hunter; held, the Storm takes its hardest bumps.',
  'hunter|frost':
    'The Frost is the slowest ball: the Hunter’s bump lands over a quarter harder on it.',
  'hunter|thorns': 'The Hunter’s heavy bumps on the Thorns come back off its spikes.',
  'hunter|venom': 'The Venom’s poison keeps ticking while the Hunter waits for slow prey.',
  'hunter|berserker': 'The Berserker’s rage grows with every hit, and the Hunter’s bumps feed it.',
  'hunter|sniper': 'The Sniper shoots from afar; the Hunter’s snares catch it only now and then.',
  'hunter|quake': 'The Quake’s shockwaves chip the Hunter; a snared Quake takes its full bump.',
  'hunter|magnet': 'The Magnet pulls the Hunter in at full speed: its bump lands as it is.',
  'hunter|ghost':
    'The Ghost phases over the Hunter’s snares, but its fades leave it to plain bumps.',
  'hunter|necromancer':
    'The Necromancer’s skulls bite the Hunter, but its own light bumps lose to the Hunter’s.',
  'hunter|chrono': 'The Chrono rewinds what the Hunter’s heavy bumps take.',
  'hunter|titan': 'The Titan is big and easy to reach, and its weight answers the Hunter’s bumps.',
  'hunter|inferno': 'The Inferno’s fire burns a Hunter lingering by its snares.',
  'hunter|boomerang': 'The Boomerang hits from afar both ways; the Hunter needs it close and slow.',
  'hunter|bomber': 'The Bomber’s bombs blow up around the Hunter as it lays its snares.',
  'hunter|spartan':
    'The Spartan slows behind its raised shield: the Hunter’s bump lands hardest then.',
  'hunter|bloom': 'The Bloom regrows what the Hunter’s bumps take.',
  'hunter|hex':
    'The Hex curses on every bump, and its quick bumps make it no slow prey for the Hunter.',
  'hunter|spider': 'The Spider’s webs slow the Hunter, and the Spider itself stays fast prey.',
  'hunter|battery':
    'The Battery is fast prey: the Hunter’s bump lands soft on it, and its own lands heavy.',
  'hunter|slime': 'The Slime’s quick halves are fast prey: the Hunter’s bumps land soft on them.',
  'hunter|balloon':
    'The Balloon’s bumps land as they are, and the Hunter’s land as they are on it.',
  'hunter|banshee': 'The Banshee’s wail lands from afar, where the Hunter’s snares never reach.',
  'hunter|kraken':
    'The Kraken’s tentacles hold the Hunter; anchored, it is slow prey only while it squeezes.',
  'hunter|mirage':
    'The Hunter never aims, so the Mirage’s copy draws nothing: plain bumps both ways.',
  'hunter|jouster':
    'The Jouster charges too fast to hit hard, and its lance hits the Hunter triple.',
  'hunter|tortoise':
    'The slow Tortoise is the Hunter’s prey: its bump lands harder, and 3 off it is little.',
};
