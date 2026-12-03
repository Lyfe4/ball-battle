// The head-on rule in one sentence (ADR 0101), on its own so the arena's one-time head-on tip (ADR
// 0100, arena-tips.ts, in the page's first script) can say it without bringing the manual's whole
// Words table (terms.ts) with it.

/**
 * The head-on rule in one sentence. The arena's one-time head-on tip says the same words, so the
 * tip and the manual teach one rule (`MIN_IMPACT_MULTIPLIER` is a quarter: `terms.test.ts`).
 */
export const HEAD_ON_SENTENCE = 'A bump does full damage dead on, down to a quarter at a glance.';
