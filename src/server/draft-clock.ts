// The live draft's clock (ADR 0095 phase 2), pure: what it has decided by now. Every time is the
// database's (ms since the epoch), read with the start. A pick that runs out is taken from the pool
// by its own seed (`seedOf(index)`, derived from the series' key, so every host takes the same
// ball), as of its deadline, and the next pick's clock starts from that deadline: a draft nobody is
// reading still moves a pick every DRAFT_PICK_MS, and a late read catches up on all of them at
// once. A player who never opened the draft by the arrival deadline loses (`start_missed`): the
// clock then finishes the whole draft at once, so the series exists to be forfeited.
import { DRAFT_PICK_MS } from '../api/start.ts';
import type { Side } from '../sim/index.ts';
import { randomBall } from './live.ts';

/** What the clock decides from. */
export interface DraftFacts {
  /** Who picks at each step: the snake from who drafts first (`draftOrder`). */
  readonly order: readonly Side[];
  readonly picks: readonly string[];
  readonly auto: readonly number[];
  /** When the pick due runs out. */
  readonly pickBy: number;
  /** Both players must have opened the draft by then. */
  readonly arriveBy: number;
  readonly opened: Readonly<Record<Side, boolean>>;
  readonly now: number;
}

/** The draft once the clock's decisions are made: `done` when every pick is in. */
export interface DraftSettled {
  readonly picks: readonly string[];
  readonly auto: readonly number[];
  readonly pickBy: number;
  readonly done: boolean;
}

/** A player who never opened the draft in time: the draft is over for both. */
export const arrivalMissed = (facts: Pick<DraftFacts, 'arriveBy' | 'opened' | 'now'>): boolean =>
  facts.now >= facts.arriveBy && !(facts.opened.a && facts.opened.b);

/** Whether the clock has something to decide now (or every pick is in and the series is due). */
export const draftDue = (
  facts: Omit<DraftFacts, 'order' | 'auto'> & { readonly total: number },
): boolean =>
  facts.picks.length >= facts.total || facts.pickBy <= facts.now || arrivalMissed(facts);

/**
 * The draft after every decision the clock has made by `now`. `roster` is the pool before any pick;
 * `seedOf(index)` is pick `index`'s 32-bit seed. `finish`: every pick left is taken now (a player
 * left the draft).
 */
export function settleDraft(
  facts: DraftFacts,
  roster: readonly string[],
  seedOf: (index: number) => number,
  finish = false,
): DraftSettled {
  const picks = [...facts.picks];
  const auto = [...facts.auto];
  let pickBy = facts.pickBy;
  const take = (): boolean => {
    const ball = randomBall(
      roster.filter((one) => !picks.includes(one)),
      seedOf(picks.length) / 2 ** 32,
    );
    if (ball === undefined) return false;
    auto.push(picks.length);
    picks.push(ball);
    return true;
  };
  const total = facts.order.length;
  const missed = finish || arrivalMissed(facts);
  while (picks.length < total && (missed || pickBy <= facts.now)) {
    if (!take()) break;
    if (!missed) pickBy += DRAFT_PICK_MS;
  }
  return { picks, auto, pickBy, done: picks.length >= total };
}

/** Each side's balls in the order it picked them: the series' lineups (ADR 0095). */
export function lineupsOf(
  order: readonly Side[],
  picks: readonly string[],
): Readonly<Record<Side, readonly string[]>> {
  const lineups: Record<Side, string[]> = { a: [], b: [] };
  picks.forEach((ball, index) => {
    const side = order[index];
    if (side !== undefined) lineups[side].push(ball);
  });
  return lineups;
}
