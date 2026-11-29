// Why each pair in src/sim/counter-map-batch-5.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const BATCH_FIVE_REASONS: Readonly<Record<string, string>> = {
  'brawler|bomber': 'The Brawler runs into the Bomber’s bombs, and hits hard when it gets there.',
  'bomber|speedster': 'The Speedster covers the most ground, so it sets off the most Bomber bombs.',
  'frost|bomber':
    'The slow Frost sets off few of the Bomber’s bombs, but can’t outrun a blast either.',
  'thorns|bomber':
    'The Bomber’s blasts never touch the spikes, and the slow Thorns can’t keep clear.',
  'magnet|bomber': 'The Magnet pulls the Bomber close, and its heavy bumps pay back the blasts.',
  'necromancer|bomber':
    'A Bomber blast hits harder than a skull bites, and clears the Necromancer’s skull too.',
  'titan|bomber':
    'The growing Titan sets off more of the Bomber’s bombs, and its bumps pay them back.',
  'inferno|bomber':
    'One Bomber blast hits harder than the burns it takes crossing the Inferno’s fire.',
};
