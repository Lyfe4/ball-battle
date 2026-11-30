// Why each pair in src/sim/counter-map-first.ts leans as it does (ADR 0098): one line a pair,
// keyed "x|y" as the map has it, loaded with the reasons chunk (reasons/index.ts).

export const FIRST_REASONS: Readonly<Record<string, string>> = {
  'brawler|speedster': 'The Speedster’s wall bounces build its bump toward the Brawler’s hard one.',
  'frost|speedster':
    'Every Frost bump slows the Speedster, so it builds fewer stacks off the walls.',
  'brawler|frost': 'The Brawler bumps harder, but the Frost has more health and slows it.',
  'thorns|brawler': 'The Brawler bumps hardest, so it hurts itself most on the Thorns’ spikes.',
  'thorns|speedster':
    'The Speedster’s rush is never reflected, but its plain bumps meet the Thorns’ spikes.',
  'thorns|frost': 'The Frost bumps hard into the Thorns’ spikes, and each bump slows the Thorns.',
};
