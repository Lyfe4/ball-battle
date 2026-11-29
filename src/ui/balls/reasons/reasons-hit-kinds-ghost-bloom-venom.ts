// Why each pair in src/sim/counter-map-hit-kinds-ghost-bloom-venom.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const HIT_KIND_GHOST_BLOOM_VENOM_REASONS: Readonly<Record<string, string>> = {
  'bloom|brawler': 'The Bloom regrows between bumps, and the Brawler bumps hardest.',
  'bloom|speedster': 'The Speedster’s rushes shut the Bloom’s bud, and the Bloom bumps harder.',
  'bloom|frost': 'The Frost’s slow keeps bumps rare, and the Bloom regrows in the gaps.',
  'bloom|thorns':
    'The slow Thorns leaves the Bloom time to regrow, more than the spikes take back.',
  'bloom|venom': 'Every Venom poison tick shuts the Bloom’s bud and starts its 2 s wait again.',
  'bloom|magnet': 'The Magnet pulls the Bloom into hard bumps, and each one shuts its bud.',
  'bloom|necromancer':
    'Skull bites shut the Bloom’s bud, and the Bloom bumps harder than the Necromancer.',
  'bloom|titan': 'The Titan’s late bumps take more than the Bloom regrows between them.',
  'bloom|inferno': 'The Inferno’s fire burns every 0.2 s, so the Bloom’s bud rarely opens.',
  'bloom|bomber': 'A Bomber blast takes over half the Bloom’s health and shuts its bud.',
  'venom|brawler': 'The Venom’s poison chips the Brawler, and the Brawler bumps hard.',
  'venom|speedster': 'Every bump with the Venom poisons the Speedster for 15 more over 1.8 s.',
  'venom|frost': 'The Venom’s poison works through the cold, and the Frost’s bumps slow the Venom.',
  'venom|thorns':
    'The Venom’s poison never touches the Thorns’ spikes, and its light bumps barely feel them.',
  'venom|magnet':
    'The Magnet pulls in more of the Venom’s poisoning bumps, and its own bumps hit harder.',
  'venom|necromancer':
    'The Venom’s poison ticks on the Necromancer; its one skull bites only now and then.',
  'venom|titan': 'The Venom’s poison chips the Titan, and the Titan’s bumps grow harder.',
  'venom|inferno': 'The Venom poisons with each bump; the Inferno burns along its trail.',
  'venom|bomber': 'The Venom poisons with each bump; the Bomber’s bombs blast where it has been.',
};
