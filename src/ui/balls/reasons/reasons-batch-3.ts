// Why each pair in src/sim/counter-map-batch-3.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const BATCH_THREE_REASONS: Readonly<Record<string, string>> = {
  'brawler|magnet': 'The Magnet pulls the Brawler in, and both bump about as hard.',
  'magnet|speedster': 'The Magnet’s pull turns the Speedster off the walls that build its rush.',
  'magnet|frost': 'The Magnet pulls the Frost into bumps, and every Frost bump slows the Magnet.',
  'thorns|magnet':
    'The Magnet pulls itself onto the Thorns’ spikes, and its hard bumps come back at it.',
  'brawler|necromancer':
    'The Necromancer’s skulls bite the Brawler, and the Brawler bumps far harder.',
  'necromancer|speedster':
    'Skull bites chip the Speedster, but its rush reaches the Necromancer quickly.',
  'necromancer|frost':
    'The Necromancer’s skulls chip the Frost’s big health, and its bumps slow the Necromancer.',
  'necromancer|thorns':
    'The Necromancer’s skulls bite past the spikes, but the Thorns bump harder.',
  'magnet|necromancer':
    'Every skull bite on the Magnet pulls the Necromancer into its heavy bumps.',
};
