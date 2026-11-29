// Why each pair in src/sim/counter-map-rules-out-boomerang.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const RULES_OUT_BOOMERANG_REASONS: Readonly<Record<string, string>> = {
  'bloom|boomerang':
    'The Boomerang’s throw hits out and back, so the Bloom is rarely left alone for 2 s.',
  'boomerang|bomber':
    'The Boomerang throws from range and seldom crosses the Bomber’s bombs, but hits lightly.',
  'boomerang|inferno':
    'The Boomerang hits the Inferno twice a throw, more than the fire burns back.',
  'brawler|boomerang': 'The Boomerang chips from range, and the Brawler bumps hard up close.',
  'chrono|boomerang':
    'The Boomerang’s 7 is far too small for the Chrono to rewind, and it can hit twice.',
  'frost|boomerang':
    'The slow Frost is easy for the Boomerang to hit twice, but its big health holds out.',
  'magnet|boomerang':
    'Every boomerang hit on the Magnet starts a pull, dragging the Boomerang into a brawl.',
  'necromancer|boomerang':
    'The Boomerang throws at the Necromancer’s skull when nearer, and the skull stops it.',
  'speedster|boomerang':
    'The Speedster outruns the Boomerang’s throw and closes in while it is away.',
  'thorns|boomerang':
    'The Boomerang’s throw never touches the spikes, and the Thorns’ big health takes it.',
  'titan|boomerang':
    'The Boomerang’s throws land while the Titan is small, but it grows and bumps harder.',
  'venom|boomerang': 'The Venom poisons with each bump, and the Boomerang chips it between them.',
};
