// This device's bot picks (bot-picks.ts), one for the page: the series counts them, the progress
// sync sends them and Profile shows them.
import { createBotPicks } from './bot-picks.ts';
import { browserStorage } from './storage.ts';

export const botPicks = createBotPicks(browserStorage);

// The old device tally (ADR 0024 addendum of 2026-11-29), which mixed online and bot rounds and
// can't be split: dropped (ADR 0102).
try {
  browserStorage().removeItem('ballbattle.picks');
} catch {
  // Storage that throws holds nothing to drop.
}
