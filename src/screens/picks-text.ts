// What Profile says of "Your picks" (ADR 0024 addendum of 2026-11-29): how often the player's ball
// was the one the counter map favours, over the rounds this device has seen (pick-tally.ts). The
// share of rounds a mark favoured, never a win rate. Pure, so every state is tested without a DOM.
import type { PickTally } from '../app/pick-tally.ts';
import type { StatFact } from './record-text.ts';

export const PICKS_TITLE = 'Your picks';
/** Before the first round on this device. */
export const PICKS_EMPTY =
  'Finish a round and this shows how often your ball was the favoured one.';

/** The share of rounds favoured, whole percent: "62%". */
export function favouredShare({ rounds, favoured }: PickTally): string {
  return `${String(Math.round((favoured / Math.max(1, rounds)) * 100))}%`;
}

/** The card's two facts: the share favoured and the rounds it is out of. */
export function picksFacts(tally: PickTally): readonly StatFact[] {
  return [
    { value: favouredShare(tally), label: 'Favoured' },
    { value: String(tally.rounds), label: tally.rounds === 1 ? 'Round' : 'Rounds' },
  ];
}

/** Under the facts: the stat in words, and what it counts. */
export function picksNote(tally: PickTally): string {
  return `Favoured in ${favouredShare(tally)} of rounds. Rounds you finished on this device, bot games included.`;
}
