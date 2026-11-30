// Why each pair in src/sim/counter-map-batch-4.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const BATCH_FOUR_REASONS: Readonly<Record<string, string>> = {
  'brawler|titan':
    'The Titan grows and bumps harder as it goes; the Brawler hits hard from the start.',
  'titan|speedster':
    'The Speedster’s rush lands while the Titan is small; grown, the Titan bumps harder.',
  'titan|frost': 'The Titan grows and bumps harder, and every Frost bump slows it.',
  'thorns|titan':
    'The bigger the Titan grows, the harder each bump comes back off the Thorns’ spikes.',
  'titan|magnet': 'The Magnet’s pull drags the growing Titan into the bumps both of them want.',
  'titan|necromancer':
    'The Titan meets each skull as it grows, and the Necromancer raises a new one.',
  'brawler|inferno': 'The Inferno’s fire burns the Brawler, and the Brawler bumps far harder.',
  'speedster|inferno':
    'The Speedster races through the Inferno’s fire and bumps harder between burns.',
  'inferno|frost': 'The slow Frost lingers in the Inferno’s fire, and its bumps slow the Inferno.',
  'inferno|thorns': 'The Inferno’s fire never touches the spikes, and it burns the slow Thorns.',
  'magnet|inferno': 'The Magnet pulls the Inferno in, and into the Inferno’s fire trail too.',
  'inferno|necromancer': 'The Inferno’s fire burns up the skulls, and the Necromancer behind them.',
  'inferno|titan':
    'The growing Titan crosses more of the Inferno’s fire, but bumps harder as it grows.',
};
