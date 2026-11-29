// Why each pair in src/sim/counter-map-rules-out-storm-quake.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const RULES_OUT_STORM_QUAKE_REASONS: Readonly<Record<string, string>> = {
  'archer|storm': 'Archer arrows hit more often; the Storm’s lightning hits harder.',
  'berserker|storm':
    'A Storm strike stores just one rage, and the Berserker’s big health takes it.',
  'brawler|storm': 'The Storm’s lightning hits from afar, and the Brawler bumps hard up close.',
  'chrono|storm': 'Each Storm strike hits for 42, a big hit the Chrono rewinds.',
  'magnet|storm': 'The Magnet pulls the Storm into a brawl, but the strikes still land.',
  'necromancer|storm':
    'A Storm strike clears the skull, and the Necromancer raises a new one 0.9 s later.',
  'speedster|storm':
    'The Speedster leaves most warning circles in time, and rushes the Storm between strikes.',
  'storm|bloom': 'Storm strikes hit hard, but each dodged one gives the Bloom time to regrow.',
  'storm|bomber': 'The Storm’s strikes and the Bomber’s bombs can both be dodged, as often as not.',
  'storm|boomerang': 'The Storm’s lightning and the Boomerang’s throw both hit from afar.',
  'storm|frost':
    'The slow Frost leaves the Storm’s circle late, but its big health takes a strike.',
  'storm|inferno': 'The Storm strikes from afar; the Inferno burns along its trail.',
  'storm|quake': 'The Storm lands one big strike; the Quake sends many small shockwaves.',
  'storm|sniper': 'The Storm’s strike hits harder; the Sniper’s shot comes with less warning.',
  'storm|thorns':
    'Storm lightning never touches the spikes, and one strike outweighs the Thorns’ bumps.',
  'storm|vampire':
    'One Storm strike hits for 42, more than the Vampire’s 37, and heals it nothing.',
  'titan|storm': 'The grown Titan is a big target for lightning, and its bumps pay the Storm back.',
  'venom|storm': 'A Storm strike outhits the Venom’s poison, but every bump poisons the Storm.',
  'archer|quake': 'The Quake’s shockwaves and the Archer’s arrows both chip without a bump.',
  'brawler|quake':
    'The Quake’s shockwaves chip the Brawler at the walls, and the Brawler bumps harder.',
  'chrono|quake':
    'The Quake’s shockwaves come off every wall, each too small for the Chrono to rewind.',
  'frost|quake':
    'Frost bumps slow the Quake to fewer walls, but each shockwave still chips the Frost.',
  'inferno|quake': 'The Quake bumps for 15 to the Inferno’s 7, and both hurt without a touch.',
  'magnet|quake': 'The Magnet’s pull drags the Quake away from the walls its shockwaves come from.',
  'quake|berserker':
    'Every small shockwave stores rage, so the Berserker’s next bump hits the Quake harder.',
  'quake|bloom': 'Each Quake shockwave shuts the Bloom’s bud, and they come off every wall.',
  'quake|bomber':
    'The Quake races to the walls for shockwaves and crosses the Bomber’s bombs on the way.',
  'quake|boomerang': 'The Quake’s shockwaves and the Boomerang’s throw both chip without a bump.',
  'quake|necromancer':
    'Wide Quake shockwaves clear the skull before it arrives, and chip the Necromancer.',
  'quake|sniper': 'The Quake shakes the walls; the Sniper fires one heavy shot every 2 s.',
  'quake|speedster':
    'The Speedster covers the most ground, so it runs into the most Quake shockwaves.',
  'quake|thorns':
    'The Quake’s shockwaves are never reflected, but its bumps meet the Thorns’ spikes.',
  'quake|vampire':
    'The Quake’s shockwaves chip the Vampire from afar, and it heals off every bump.',
  'quake|venom': 'The Quake chips at the walls; the Venom’s poison ticks after each bump.',
  'titan|quake':
    'The grown Titan is a big target for shockwaves, and its bumps pay the Quake back.',
};
