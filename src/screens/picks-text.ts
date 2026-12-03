// What Profile says of "Your picks" (ADR 0024 addendum of 2026-11-29, ADR 0102): how often the
// player's ball was the one the counter map favours. For an account, the server's one total (online
// rounds from the series, bot rounds from every device); for a guest, the rounds against the bot on
// this device. The share of rounds a mark favoured, never a win rate. Pure, so every state is tested
// without a DOM.
import type { PickCounts } from '../api/record.ts';
import type { StatFact } from './record-text.ts';

export const PICKS_TITLE = 'Your picks';
/** Before the first round counted. */
export const PICKS_EMPTY =
  'Finish a round and this shows how often your ball was the favoured one.';

/** Whose rounds: the account's, on every device, or this device's against the bot. */
export type PicksScope = 'account' | 'device';

/** The share of rounds favoured, whole percent: "62%". */
export function favouredShare({ rounds, favoured }: PickCounts): string {
  return `${String(Math.round((favoured / Math.max(1, rounds)) * 100))}%`;
}

/** The card's two facts: the share favoured and the rounds it is out of. */
export function picksFacts(counts: PickCounts): readonly StatFact[] {
  return [
    { value: favouredShare(counts), label: 'Favoured' },
    { value: String(counts.rounds), label: counts.rounds === 1 ? 'Round' : 'Rounds' },
  ];
}

/** Under the facts: the stat in words, and what it counts. */
export function picksNote(counts: PickCounts, scope: PicksScope): string {
  const share = `Favoured in ${favouredShare(counts)} of rounds.`;
  return scope === 'account'
    ? `${share} Every round you finished, online and against the bot, on every device.`
    : `${share} Rounds against the bot on this device; signed in, your online rounds count too.`;
}
