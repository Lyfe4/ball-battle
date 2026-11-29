// Why each pair in src/sim/counter-map-poseidon.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const POSEIDON_REASONS: Readonly<Record<string, string>> = {
  'poseidon|spider': 'Poseidon’s wave carries the Spider off its webs and into the wall.',
  'poseidon|thorns':
    'Almost all of Poseidon’s damage is the wall, and Thorns’ spikes answer only bumps.',
  'poseidon|bloom': 'Every crash Poseidon causes pauses the Bloom’s regrowth; it rarely opens.',
  'poseidon|frost':
    'The slow Frost can’t get out of Poseidon’s wave, and its slowing bumps come seldom.',
  'poseidon|chrono': 'Each of Poseidon’s crashes is small, under what the Chrono rewinds.',
  'poseidon|hunter': 'Poseidon’s wave carries the Hunter away from its snares and into the wall.',
  'poseidon|brawler': 'The Brawler’s bumps hit harder, Poseidon’s walls more often.',
  'poseidon|slime': 'Poseidon’s wave carries both of the Slime’s halves, but each crash is small.',
  'poseidon|kraken': 'The Kraken is carried like any ball, and its crush ticks on Poseidon.',
  'poseidon|battery':
    'Poseidon’s crashes stay under what the Battery stores; bump for crash, even.',
  'poseidon|spartan': 'The Spartan halves a crash, but Poseidon’s wave drags it off its plant.',
  'poseidon|necromancer': 'The Necromancer’s skulls keep hitting while Poseidon’s wave carries it.',
  'poseidon|vampire': 'The Vampire heals from bumps, and Poseidon’s damage is the wall.',
  'poseidon|tortoise': 'The Tortoise’s shell takes 3 off a crash, but Poseidon’s wave carries it.',
  'poseidon|mirage': 'Poseidon’s wave carries the Mirage itself, not its copy.',
  'poseidon|balloon': 'The floating Balloon drifts on Poseidon’s wave like any ball.',
  'poseidon|hex': 'The Hex’s curse and Poseidon’s waves trade evenly.',
  'poseidon|banshee': 'The Banshee’s wail lands whole and Poseidon’s wall lands steady.',
  'poseidon|inferno': 'The Inferno leaves fire wherever Poseidon’s wave throws it.',
  'poseidon|sniper': 'The Sniper shoots from afar but Poseidon’s wave carries it to the wall.',
  'poseidon|hydra': 'Poseidon’s 14 crash grows a Hydra head, but the wave still carries it.',
  'poseidon|storm': 'The Storm’s strikes and Poseidon’s crashes trade evenly.',
  'poseidon|speedster': 'The Speedster crosses Poseidon’s wave quickly but crashes all the same.',
  'poseidon|boomerang': 'The Boomerang hits from afar, and Poseidon’s wave still carries it.',
  'poseidon|archer': 'The Archer shoots from afar, and Poseidon’s wave still carries it.',
  'poseidon|venom': 'The Venom’s poison adds up while Poseidon’s light bump does little.',
  'poseidon|berserker': 'Every crash Poseidon causes feeds the Berserker’s rage.',
  'poseidon|bomber':
    'The Bomber’s bombs wait where Poseidon’s wave throws it back across the court.',
  'poseidon|quake':
    'Poseidon’s wave throws the Quake into walls, and every wall it hits is a shockwave.',
  'poseidon|magnet': 'The Magnet pulls Poseidon in against its own wave.',
  'poseidon|ghost':
    'The phased Ghost isn’t carried by Poseidon’s wave, and its spectral hits land.',
  'poseidon|titan': 'The grown Titan barely moves in Poseidon’s wave and bumps hard.',
  'poseidon|jouster': 'The Jouster’s lance meets Poseidon head-on before the waves add up.',
};
