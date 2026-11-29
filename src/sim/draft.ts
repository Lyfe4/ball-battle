// How lineups are made (ADR 0095). A `blind` lineup is set without seeing the other side's, as every
// series before the draft. A `draft` is picked in turns from one pool: each side sees the other's
// picks, and a ball taken by one is gone for the other. The order is a snake (first, then the other
// twice, then the first twice, ...), so neither side gets two of the best balls in a row. A seeded
// coin toss picks who drafts first, and the other side shows first in round 1, so the first pick
// is paid for with the first show (as measured in `proposals-skill/RANKED.md`).
//
// A draft's balls, in the order each side picked them, are the series' lineups (`SeriesSetup.a`
// and `.b`): with the snake and the toss they say who picked what when, so a verifier replays a
// bot's every draft pick from them and nothing else is stored. Pure and deterministic, like the
// rest of the sim.
import { firstToShowOf } from './series-seeds.ts';
import type { BestOf, SeriesSetup, Side } from './series.ts';

/** How a series' lineups are made (ADR 0095); undefined in a setup is `blind`. */
export type LineupKind = 'blind' | 'draft';
export const LINEUP_KINDS: readonly LineupKind[] = ['blind', 'draft'];

/**
 * Balls each side drafts. A casual draft is one more than its length (6 for a Best of 5), so even
 * the last round is a pick; ranked will draft 8 (ADR 0095).
 */
export type DraftSize = 4 | 6 | 8;
export const DRAFT_SIZES: readonly DraftSize[] = [4, 6, 8];

/** The draft size a series of `bestOf` plays when nothing else is chosen: one ball spare. */
export const draftSizeFor = (bestOf: BestOf): DraftSize => (bestOf === 3 ? 4 : 6);

/** A draft size a setup names, if it is one the game plays at that length. */
export const asDraftSize = (value: unknown, bestOf: BestOf): DraftSize | undefined =>
  DRAFT_SIZES.find((size) => size === value && size > bestOf);

/**
 * Round rules a later ranked format switches on (ADR 0095): kept in the setup's type so a stored
 * series names them, but only their defaults are played today. `showTwo`: the side showing first
 * shows two balls and the answerer chooses which to fight. `fightsPerRound`: a round is won by
 * winning the best of that many fights.
 */
export const DEFAULT_SHOW_TWO = false;
export type FightsPerRound = 1 | 3;
export const DEFAULT_FIGHTS_PER_ROUND: FightsPerRound = 1;

const other = (side: Side): Side => (side === 'a' ? 'b' : 'a');

export const lineupKindOf = (setup: Pick<SeriesSetup, 'lineup'>): LineupKind =>
  setup.lineup ?? 'blind';

/** Who drafts first: the side that does not show first in round 1 (the toss, `firstToShowOf`). */
export const firstDrafterOf = (setup: Pick<SeriesSetup, 'seed' | 'seeds'>): Side =>
  other(firstToShowOf(setup));

/**
 * Who picks at each step of a draft of `size` balls a side: the snake A, B, B, A, A, B, B, ...
 * from `first`. Both sides end with `size` balls.
 */
export function draftOrder(first: Side, size: number): readonly Side[] {
  return Array.from({ length: 2 * size }, (_, index) =>
    index % 4 === 0 || index % 4 === 3 ? first : other(first),
  );
}

/** A draft under way: who drafts first, how many each, and each side's balls in the order picked. */
export interface DraftState {
  readonly first: Side;
  readonly size: number;
  readonly a: readonly string[];
  readonly b: readonly string[];
}

export function startDraft(first: Side, size: number): DraftState {
  return { first, size, a: [], b: [] };
}

/** Every ball either side has taken. */
export const takenOf = (draft: DraftState): readonly string[] => [...draft.a, ...draft.b];

/** The side due to pick next, or undefined once both have their balls. */
export function draftTurn(draft: DraftState): Side | undefined {
  return draftOrder(draft.first, draft.size)[draft.a.length + draft.b.length];
}

/** The balls still in the pool, in the roster's order. */
export function poolOf(draft: DraftState, roster: readonly string[]): readonly string[] {
  const taken = new Set(takenOf(draft));
  return roster.filter((id) => !taken.has(id));
}

/** Records the due side's pick. Throws when the draft is over or the ball is taken or unknown. */
export function recordDraftPick(
  draft: DraftState,
  ball: string,
  roster: readonly string[],
): DraftState {
  const side = draftTurn(draft);
  if (side === undefined) throw new Error('The draft is over');
  if (!poolOf(draft, roster).includes(ball)) throw new Error(`"${ball}" is not in the pool`);
  return { ...draft, [side]: [...draft[side], ball] };
}

/**
 * The picks of a finished draft in the order they were made, with who made each: what a replay
 * walks. Undefined when the two lineups can't be one draft of this order (wrong sizes).
 */
export function draftSteps(
  first: Side,
  a: readonly string[],
  b: readonly string[],
): readonly { readonly side: Side; readonly ball: string }[] | undefined {
  if (a.length !== b.length) return undefined;
  const next = { a: 0, b: 0 };
  const lineups = { a, b };
  return draftOrder(first, a.length).map((side) => {
    const ball = lineups[side][next[side]] ?? '';
    next[side]++;
    return { side, ball };
  });
}
