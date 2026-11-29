// A series (ADR 0017, docs/vision.md): two lineups of three different balls, first to two round
// wins; or a Best of 5 (ADR 0048), five balls each, first to three. A drafted lineup (ADR 0095,
// `draft.ts`) is larger than its length, so every round is a pick. Draft formats (ADR 0019, 0021, 0035) decide who plays when: blind order; reveal, then
// take turns showing first; or showdown, where both open at once and then the winner of a round
// shows first and the loser answers. Pure and deterministic like the rest of the sim, so a server can replay a
// series from its setup to verify a reported result (series-verify.ts).
import { attemptSeed, firstToShowOf, roundSeedOf, suddenDeathWinner } from './series-seeds.ts';
import type { MatchResult, WorldState } from './types.ts';
import {
  BEST_OF,
  DEFAULT_BEST_OF,
  MAX_ATTEMPTS,
  type BestOf,
  type Format,
  type Lineup,
  type NextMatch,
  type Outcome,
  type RoundRecord,
  type SeriesSetup,
  type SeriesState,
  type Side,
} from './series-types.ts';
import { lineupKindOf } from './draft.ts';

export * from './series-types.ts';

export {
  attemptSeed,
  firstToShowOf,
  revealFirst,
  roundSeed,
  roundSeedOf,
  suddenDeathWinner,
} from './series-seeds.ts';
export type { SeriesSeeds } from './series-seeds.ts';

export const bestOfOf = (setup: SeriesSetup): BestOf => setup.bestOf ?? DEFAULT_BEST_OF;

/** Round wins that take a series of this length: a majority of its rounds. */
export const winsNeededOf = (bestOf: BestOf): number => (bestOf + 1) / 2;

/** A length a link or a save names, if it is one the game plays. */
export const asBestOf = (value: unknown): BestOf | undefined =>
  BEST_OF.find((length) => length === value);

/** True for `size` different ids, all in `validIds`. */
export function isValidLineup(
  ids: readonly string[],
  validIds: readonly string[],
  size: number,
): ids is Lineup {
  return (
    ids.length === size && new Set(ids).size === size && ids.every((id) => validIds.includes(id))
  );
}

export function startSeries(setup: SeriesSetup): SeriesState {
  return { setup, rounds: [], pending: [], winner: undefined, picks: [] };
}

export const formatOf = (setup: SeriesSetup): Format => setup.format ?? 'blind';

export const otherSide = (side: Side): Side => (side === 'a' ? 'b' : 'a');

/** A side's balls not yet played in a finished round, in the order it set. */
export function remainingOf(state: SeriesState, side: Side): readonly string[] {
  const played = new Set(state.rounds.map((round) => round[side]));
  return state.setup[side].filter((id) => !played.has(id));
}

/** The ball a side plays in the coming round: its pick for that round, else its next in order. */
export function nextBallOf(state: SeriesState, side: Side): string | undefined {
  const round = state.rounds.length;
  const pick = state.picks.find((p) => p.round === round && p.side === side);
  return pick?.ball ?? remainingOf(state, side)[0];
}

/** Balls a side brings: the series' length, or a draft's size (ADR 0095). */
export const lineupSizeOf = (setup: SeriesSetup): number =>
  lineupKindOf(setup) === 'draft' ? (setup.draftSize ?? bestOfOf(setup)) : bestOfOf(setup);

/**
 * Rounds whose balls are picked: every round in which a side still has more than one ball left.
 * A lineup of the series' length leaves the last round's balls without a choice; a draft's spare
 * ball makes every round a pick (ADR 0095).
 */
export const pickedRoundsOf = (setup: SeriesSetup): number =>
  Math.min(bestOfOf(setup), lineupSizeOf(setup) - 1);

/**
 * Who shows first in each round of a `reveal` series, then who answers (ADR 0021, 0029, 0048): the
 * toss winner shows first in round 1, then the sides alternate. A round with one ball left a side
 * has no picks: each side plays the ball it has left.
 */
export function revealTurnsOf(setup: SeriesSetup): readonly (readonly Side[])[] {
  const first = firstToShowOf(setup);
  return Array.from({ length: pickedRoundsOf(setup) }, (_, round) => {
    const shows = round % 2 === 0 ? first : otherSide(first);
    return [shows, otherSide(shows)];
  });
}

/**
 * Who picks in each round of a `showdown` series, in the order the picks are recorded (ADR 0035,
 * 0048): round 1 both at once (A's recorded first, but neither sees the other's); in every later
 * round but the last, the winner of the round before shows first and the loser answers. The last
 * round has no picks, unless a draft left a ball spare (`pickedRoundsOf`). Only rounds whose turns
 * are known yet are listed.
 */
export function showdownTurnsOf(state: SeriesState): readonly (readonly Side[])[] {
  const picking = pickedRoundsOf(state.setup);
  const later = state.rounds
    .slice(0, picking - 1)
    .map((round): readonly Side[] => [round.winner, otherSide(round.winner)]);
  return [['a', 'b'], ...later];
}

/**
 * The side that must pick its ball before the next round, if any: whoever's turn it is in the
 * round (`revealTurnsOf`, `showdownTurnsOf`), until every side due has picked. A blind series has
 * no picks.
 */
export function awaitingPick(state: SeriesState): Side | undefined {
  const format = formatOf(state.setup);
  if (state.winner !== undefined || state.pending.length > 0 || format === 'blind')
    return undefined;
  const round = state.rounds.length;
  const turns = format === 'reveal' ? revealTurnsOf(state.setup) : showdownTurnsOf(state);
  const picked = (side: Side) => state.picks.some((p) => p.round === round && p.side === side);
  return turns[round]?.find((side) => !picked(side));
}

/** Records the due pick. Throws when no pick is due or the ball isn't one the side has left. */
export function recordPick(state: SeriesState, ball: string): SeriesState {
  const side = awaitingPick(state);
  if (side === undefined) throw new Error('No pick is due');
  if (!remainingOf(state, side).includes(ball)) {
    throw new Error(`"${ball}" is not a ball side ${side} has left`);
  }
  return { ...state, picks: [...state.picks, { round: state.rounds.length, side, ball }] };
}

/** The setup with every pick so far: what a link stores to replay the series. */
export function setupWithPicks(state: SeriesState): SeriesSetup {
  if (formatOf(state.setup) === 'blind') return state.setup;
  return { ...state.setup, picks: state.picks.map((pick) => pick.ball) };
}

/** Round wins so far for each side. */
export function scoreOf(state: SeriesState): Readonly<Record<Side, number>> {
  const wins = (side: Side) => state.rounds.filter((round) => round.winner === side).length;
  return { a: wins('a'), b: wins('b') };
}

/** The next match to play, or undefined once the series is decided or while a pick is due. */
export function nextMatch(state: SeriesState): NextMatch | undefined {
  if (state.winner !== undefined || awaitingPick(state) !== undefined) return undefined;
  const round = state.rounds.length;
  const a = nextBallOf(state, 'a');
  const b = nextBallOf(state, 'b');
  if (a === undefined || b === undefined) return undefined;
  const attempt = state.pending.length;
  return { round, attempt, seed: attemptSeed(roundSeedOf(state.setup, round), attempt), a, b };
}

/**
 * Records how the next match ended. A win ends the round; a draw replays it with the next attempt
 * seed, and the MAX_ATTEMPTS-th draw goes to sudden death. The series ends as soon as a side has
 * the wins it needs, so a 2-0 never plays round 3 (nor a 3-0 or 3-1 round 5). Throws once the
 * series is decided.
 */
export function recordOutcome(state: SeriesState, outcome: Outcome): SeriesState {
  const match = nextMatch(state);
  if (match === undefined) {
    throw new Error(
      awaitingPick(state) === undefined
        ? 'The series is already decided'
        : 'A pick is due before the next round',
    );
  }
  const outcomes = [...state.pending, outcome];
  if (outcome === 'draw' && outcomes.length < MAX_ATTEMPTS) {
    return { ...state, pending: outcomes };
  }
  const seedOfRound = roundSeedOf(state.setup, match.round);
  const suddenDeath = outcome === 'draw';
  const record: RoundRecord = {
    round: match.round,
    a: match.a,
    b: match.b,
    seeds: outcomes.map((_, attempt) => attemptSeed(seedOfRound, attempt)),
    outcomes,
    winner: suddenDeath ? suddenDeathWinner(seedOfRound) : outcome,
    suddenDeath,
  };
  const next: SeriesState = { ...state, rounds: [...state.rounds, record], pending: [] };
  const score = scoreOf(next);
  const needed = winsNeededOf(bestOfOf(state.setup));
  const winner = score.a >= needed ? 'a' : score.b >= needed ? 'b' : undefined;
  return { ...next, winner };
}

/** Which side a finished match's result favours: slot A is ball-0, slot B is ball-1. */
export function outcomeOf(result: MatchResult, world: WorldState): Outcome {
  if (result.kind === 'draw') return 'draw';
  return result.winnerId === world.balls[0]?.id ? 'a' : 'b';
}
