// Why each pair in src/sim/counter-map-mirage.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const MIRAGE_REASONS: Readonly<Record<string, string>> = {
  'mirage|brawler': 'The Brawler only bumps, so the Mirage’s copy fools nothing.',
  'mirage|speedster': 'The Speedster hits by bumping, so the Mirage’s copy never fools it.',
  'mirage|vampire': 'The Mirage’s heavy bumps heal the Vampire, and its copy fools no bumper.',
  'mirage|archer': 'The Archer’s arrows fly at the copy while the real Mirage bumps in.',
  'mirage|storm': 'Storm lightning on the copy pops it, but the next strike finds the Mirage.',
  'mirage|frost': 'The Frost’s slow comes with a bump, so the Mirage’s copy takes none of it.',
  'mirage|thorns':
    'The Mirage’s heavy bumps come back off the Thorns’ spikes, and the copy can’t take those.',
  'mirage|venom': 'The Venom’s poison comes with a bump, so the Mirage’s copy never takes it.',
  'mirage|berserker':
    'The Berserker’s rage comes out in bumps, which the Mirage’s copy can’t take.',
  'mirage|sniper': 'One Sniper shot pops the copy, and the next locks onto the Mirage.',
  'mirage|quake': 'The Quake’s shockwaves aren’t aimed: they reach the Mirage, copy or not.',
  'mirage|magnet': 'The Magnet pulls the real Mirage, never its copy.',
  'mirage|ghost': 'The Ghost aims nothing, so the Mirage’s copy changes nothing.',
  'mirage|necromancer':
    'The skull bites the real Mirage, and the Mirage bumps far harder than the Necromancer.',
  'mirage|chrono': 'The Chrono only bumps, so the Mirage’s copy fools nothing it does.',
  'mirage|titan': 'The Titan only bumps, so the Mirage’s copy changes nothing.',
  'mirage|inferno': 'The Inferno’s fire is never aimed, so the Mirage’s copy changes nothing.',
  'mirage|boomerang': 'The Boomerang throws at the Mirage’s copy, so most throws only pop it.',
  'mirage|bomber': 'The Bomber’s bombs aim at nothing, so the Mirage’s copy changes nothing.',
  'mirage|spartan':
    'The Spartan’s spear flies at the copy, so only its shield holds the Mirage off.',
  'mirage|bloom':
    'The Bloom regrows between bumps, and nothing it does is aimed at the Mirage’s copy.',
  'mirage|hex': 'The Hex’s curse bursts for 21 on the Mirage, and the copy can’t take a curse.',
  'mirage|spider': 'The Spider’s webs nip the real Mirage on the walls; the copy changes nothing.',
  'mirage|battery': 'The Battery aims nothing, so the Mirage’s copy changes nothing.',
  'mirage|slime': 'The Mirage’s heavy bump splits the Slime fast, then both halves bump it.',
  'mirage|balloon': 'The Mirage and the Balloon trade heavy bumps, and neither aims a thing.',
  'mirage|banshee': 'The Banshee’s wail rings all around, so the Mirage’s copy changes nothing.',
  'mirage|kraken':
    'The Kraken’s tentacles rise where the real Mirage is heading, never at its copy.',
};
