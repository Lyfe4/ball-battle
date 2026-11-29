// Why each pair in src/sim/counter-map-spider.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const SPIDER_REASONS: Readonly<Record<string, string>> = {
  'spider|brawler': 'The Spider’s webs slow and nip the Brawler, but its hard bumps still land.',
  'spider|speedster':
    'The Speedster hits the most walls, and every Spider web slows it right down.',
  'spider|vampire': 'A Spider web’s nip of 3 barely dents the Vampire’s healing.',
  'spider|archer':
    'A Spider web’s slow costs the Archer little: its arrows still fly at full speed.',
  'spider|storm': 'The Spider’s webs slow the Storm, and the Storm’s strikes come one at a time.',
  'spider|frost': 'The Frost and the Spider both slow the other, so neither outruns anyone.',
  'spider|thorns':
    'A Spider web’s nip is no bump, so the Thorns’ spikes skip it, but its bumps meet them.',
  'spider|venom': 'The Venom’s poison and the Spider’s nips both chip away.',
  'spider|berserker':
    'Every Spider web nip stores the Berserker rage, and its big health shrugs them off.',
  'spider|sniper': 'The Sniper hits hard from afar, and the Spider’s webs slow it.',
  'spider|quake':
    'Webs slow the Quake to fewer walls and shockwaves, but those still land on the Spider.',
  'spider|magnet':
    'The Magnet’s pull steers the Spider off its line, toward bumps instead of walls.',
  'spider|ghost': 'A phased Ghost slips through a Spider web; a solid one is caught.',
  'spider|necromancer': 'The Spider’s webs catch only the Necromancer, never its skulls.',
  'spider|chrono': 'The Spider’s webs nip and slow the Chrono, and a nip is too small to rewind.',
  'spider|titan': 'A Titan caught in Spider webs still grows, and its bumps get heavier.',
  'spider|inferno': 'The Spider nips at the walls; the Inferno burns along its trail.',
  'spider|boomerang':
    'A Spider web’s slow costs the Boomerang’s throw nothing, and each pass chips the Spider.',
  'spider|bomber': 'A web’s slow doesn’t stop a Bomber blast, and each bomb costs the Spider 28.',
  'spider|spartan':
    'The Spartan’s shield halves the Spider’s nips, and the spear lands however slow it is.',
  'spider|bloom': 'Spider webs shut the Bloom’s bud, but each nip is small.',
};
