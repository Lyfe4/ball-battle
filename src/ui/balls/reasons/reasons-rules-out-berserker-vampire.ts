// Why each pair in src/sim/counter-map-rules-out-berserker-vampire.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const RULES_OUT_BERSERKER_VAMPIRE_REASONS: Readonly<Record<string, string>> = {
  'berserker|archer':
    'Every arrow stores rage, so the Berserker’s next bump hits the Archer far harder.',
  'berserker|bloom': 'The Berserker’s raging bumps come with gaps, and the Bloom regrows in each.',
  'berserker|bomber':
    'A Bomber blast stores just one rage, and the Berserker’s big health takes it.',
  'berserker|boomerang':
    'Every Boomerang hit stores the Berserker rage for a bump the thrower can’t keep clear of.',
  'berserker|frost': 'Each Frost bump slows the Berserker and hits harder than its plain bump.',
  'berserker|inferno':
    'Every burn stores the Berserker rage, so the Inferno takes a raging bump at each meeting.',
  'berserker|necromancer':
    'Every skull bite stores rage, so the Berserker meets the Necromancer with a full bump.',
  'berserker|speedster':
    'Every Speedster bump stores the Berserker rage, and the Speedster lands bumps more often.',
  'berserker|venom':
    'Every poison tick stores rage, so each Berserker bump on the Venom hits harder.',
  'brawler|berserker': 'The Brawler’s hard bumps each store rage for the Berserker’s next one.',
  'chrono|berserker': 'A raging Berserker bump is still a bump, which the Chrono never rewinds.',
  'magnet|berserker':
    'The Magnet pulls the Berserker into the brawl, and each bump feeds its rage.',
  'sniper|berserker':
    'Sniper shots hurt the Berserker from range, but each stores rage for its next bump.',
  'thorns|berserker':
    'The Berserker’s raging bumps come back off the Thorns’ spikes, which store no rage.',
  'titan|berserker':
    'Every growing Titan bump stores rage, and the Berserker’s next bump pays it back.',
  'vampire|berserker': 'The Berserker only bumps, and the Vampire heals 95% of each one.',
  'archer|vampire': 'Archer arrows give the Vampire nothing to heal from, only a burst of speed.',
  'brawler|vampire': 'The Vampire heals off every bump, and the Brawler bumps hardest.',
  'frost|vampire':
    'The Frost’s slow doesn’t stop a bump trade, and the Vampire heals most of each one.',
  'magnet|vampire': 'The Magnet pulls the Vampire into bumps, and the Vampire heals off each.',
  'necromancer|vampire':
    'Skull bites chip the Vampire, and it heals off its bumps on the Necromancer.',
  'sniper|vampire': 'The Vampire can’t heal off a Sniper shot, but it heals off their bumps.',
  'thorns|vampire': 'The Thorns’ spikes hurt the Vampire back, but it heals more than they take.',
  'vampire|bloom': 'Each Vampire bump shuts the Bloom’s bud and heals the Vampire.',
  'vampire|bomber': 'A Bomber blast takes 28 of the Vampire’s 37 health and heals it nothing.',
  'vampire|boomerang':
    'The Boomerang’s throw gives the Vampire no bump to heal from, only speed to close in.',
  'vampire|chrono': 'The Chrono never rewinds bumps, and the Vampire heals most of each one.',
  'vampire|inferno':
    'Inferno burns speed the Vampire up, so it closes in fast and heals off its bumps.',
  'vampire|speedster':
    'The Vampire heals off each bump; the Speedster’s rush speeds it up but is never healed.',
  'vampire|titan':
    'The Vampire heals off each trade before the Titan grows big enough to outhit it.',
  'vampire|venom': 'Venom poison speeds the Vampire up, so it closes in and heals off its bumps.',
};
