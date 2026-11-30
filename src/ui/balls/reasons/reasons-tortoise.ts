// Why each pair in src/sim/counter-map-tortoise.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const TORTOISE_REASONS: Readonly<Record<string, string>> = {
  'tortoise|brawler':
    'The Brawler’s 26 bump loses only 3 to the Tortoise’s shell: plain against plain.',
  'tortoise|speedster':
    'The Speedster hits by many bumps, and the Tortoise’s shell takes 3 off every one.',
  'tortoise|vampire':
    'The Tortoise’s shell trims each Vampire bump, but the Vampire still heals from them.',
  'tortoise|archer':
    'Arrows lose 3 each to the Tortoise’s shell, and its bump is heavy on a frail Archer.',
  'tortoise|storm': 'The Storm’s 42 strike barely notices the Tortoise’s 3-point shell.',
  'tortoise|frost': 'Every Frost hit slows the slow, plain Tortoise further, so it can’t close in.',
  'tortoise|thorns':
    'Spikes send back part of each Tortoise bump; its shell trims the Thorns’ bumps.',
  'tortoise|venom':
    'Venom poison ticks of 5 land at 3 through the Tortoise’s shell, its light bump at 7.',
  'tortoise|berserker':
    'The Tortoise’s shell trims each hit, but Berserker rage bumps are too big to care.',
  'tortoise|sniper': 'A 22 Sniper shot loses only 3 to the Tortoise’s shell.',
  'tortoise|quake': 'Quake shockwaves of 7 land at 4 through the Tortoise’s shell.',
  'tortoise|magnet':
    'The Magnet’s pull forces a plain brawl; the Tortoise’s shell trims its heavy bump.',
  'tortoise|ghost': 'Ghost hits are mid-sized; the Tortoise’s shell trims each a little.',
  'tortoise|necromancer':
    'Skeleton bites and the Necromancer’s light bumps each lose 3 to the Tortoise’s shell.',
  'tortoise|chrono':
    'The Tortoise’s bump is under the Chrono’s big-hit line; its shell trims the Chrono’s.',
  'tortoise|titan': 'The grown Titan’s big bumps barely notice the Tortoise’s shell.',
  'tortoise|inferno':
    'Inferno burns of 3 land at 2 through the Tortoise’s shell, and its bump is light.',
  'tortoise|boomerang': 'The Boomerang’s 7 hits each way land at 4 through the Tortoise’s shell.',
  'tortoise|bomber': 'A 28 Bomber blast loses only 3 to the Tortoise’s shell.',
  'tortoise|spartan':
    'The spear barely notices the Tortoise’s shell; the Spartan’s shield halves its bumps.',
  'tortoise|bloom': 'The slow Tortoise leaves the Bloom alone long enough to regrow between bumps.',
  'tortoise|hex': 'The Hex curse is a share of health; the Tortoise’s shell takes only 3 off it.',
  'tortoise|spider': 'Spider web nips land halved through the Tortoise’s shell; bumps are plain.',
  'tortoise|battery':
    'The Tortoise’s bump is under the Battery’s big-hit line: plain bumps both ways.',
  'tortoise|slime': 'The Tortoise’s shell trims each Slime half’s bump, but there are two of them.',
  'tortoise|balloon': 'Plain bumps both ways; the Tortoise’s shell takes 3 off the Balloon’s.',
  'tortoise|banshee':
    'Nothing blocks the Banshee’s wail: 33 lands whole through the Tortoise’s shell.',
  'tortoise|kraken':
    'The Tortoise’s shell halves the Kraken’s crush, but a held Tortoise can’t bump.',
  'tortoise|mirage': 'The Mirage’s copy draws nothing from the bumping Tortoise: plain trades.',
  'tortoise|jouster': 'A head-on Jouster lance of 33 loses only 3 to the Tortoise’s shell.',
};
