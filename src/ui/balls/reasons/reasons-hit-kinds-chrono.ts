// Why each pair in src/sim/counter-map-hit-kinds-chrono.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const HIT_KIND_CHRONO_REASONS: Readonly<Record<string, string>> = {
  'chrono|brawler': 'The Chrono never rewinds bumps, and bumps are all the Brawler has.',
  'chrono|speedster':
    'The Chrono bumps for 22, and a stacked Speedster rush is too small to rewind.',
  'chrono|frost': 'The Frost’s bumps are never rewound, and each one slows the Chrono.',
  'chrono|thorns': 'The Thorns’ spikes hit back too softly for the Chrono to rewind.',
  'chrono|venom': 'The Venom’s poison ticks are too small for the Chrono to rewind.',
  'chrono|magnet': 'The Magnet’s pull brings the Chrono bumps, never a big hit to rewind.',
  'chrono|necromancer': 'The Necromancer’s skull bites are too small for the Chrono to rewind.',
  'chrono|titan':
    'Even a grown Titan’s bump is never rewound, and the Chrono bumps hard from the start.',
  'chrono|inferno': 'The Inferno’s burns are too small for the Chrono to rewind.',
  'chrono|bomber': 'Each Bomber blast hits for 28, big enough for the Chrono to rewind.',
  'chrono|bloom': 'The Chrono only bumps, and the Bloom regrows whenever it is left alone for 2 s.',
};
