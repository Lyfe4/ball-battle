// Why each pair in src/sim/counter-map-rules-out-archer-sniper.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const RULES_OUT_ARCHER_SNIPER_REASONS: Readonly<Record<string, string>> = {
  'archer|bloom': 'The Archer shoots every 1.8 s, so the Bloom never gets its 2 s alone.',
  'archer|bomber':
    'The Archer’s arrows hit from range, but it runs over the Bomber’s bombs like anyone.',
  'archer|boomerang': 'The Archer leads its arrows; the Boomerang’s throw can hit twice.',
  'archer|chrono':
    'Archer arrows are too small for the Chrono to rewind, and land between its bumps.',
  'archer|inferno':
    'The Archer’s arrows hit from range, more than the Inferno’s fire burns it back.',
  'archer|sniper': 'The Archer leads its arrows; the Sniper’s shot hits harder.',
  'archer|thorns':
    'Arrows never touch the spikes, but the Archer is frail when the Thorns closes in.',
  'brawler|archer': 'The Archer chips from range, and the Brawler bumps hard up close.',
  'frost|archer': 'The slow Frost is easy for the Archer to lead, so arrows land often.',
  'magnet|archer': 'Every arrow on the Magnet starts a pull that drags the Archer into its bumps.',
  'necromancer|archer': 'The Archer aims at the skull whenever it is nearer than the Necromancer.',
  'speedster|archer': 'The Speedster closes on the Archer fast, and the Archer’s bump is weak.',
  'titan|archer': 'Arrows chip the Titan while it is small; grown, it bumps the Archer hard.',
  'venom|archer': 'Arrows chip the Venom from range, and every bump poisons the Archer.',
  'brawler|sniper': 'The Sniper shoots from afar, and the Brawler bumps hard up close.',
  'chrono|sniper': 'Each Sniper shot hits for 22, big enough for the Chrono to rewind.',
  'inferno|sniper': 'A Sniper shot every 2 s outweighs the small Inferno burns it takes.',
  'magnet|sniper': 'Each Sniper shot on the Magnet starts a pull, but the shots still land.',
  'necromancer|sniper': 'The Necromancer’s skull draws the Sniper’s shots whenever it is nearer.',
  'sniper|bloom': 'Sniper shots hit hard, but each miss gives the Bloom time to regrow.',
  'sniper|bomber':
    'The Sniper shoots from range and seldom crosses bombs, but misses a moving Bomber.',
  'sniper|boomerang':
    'The Sniper and the Boomerang both hit from range, and neither stops the other.',
  'sniper|frost':
    'The Frost takes several Sniper shots, and its bumps slow the Sniper between them.',
  'sniper|thorns':
    'The Sniper’s shot never touches the spikes, and the slow Thorns can’t slip its line.',
  'sniper|venom':
    'A Sniper shot hits harder than the Venom’s poison, but every bump poisons the Sniper.',
  'speedster|sniper': 'The fast Speedster is off the Sniper’s locked line before the shot.',
  'titan|sniper': 'The grown Titan is a huge target for the shot, and bumps the Sniper hard.',
};
