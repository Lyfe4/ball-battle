// The shapes of a series (ADR 0017, 0048, 0095): its setup, the records of its rounds and picks,
// and its state. The rules that read them are `series.ts`, which re-exports everything here.
import type { DraftSize, FightsPerRound, LineupKind } from './draft.ts';
import type { SeriesSeeds } from './series-seeds.ts';

/**
 * How long a series is (ADR 0048): balls per lineup, and so the most rounds it can take. A side
 * needs a majority of them to win. Best of 3 is the default and what every setup without a
 * `bestOf` means.
 */
export type BestOf = 3 | 5;
export const BEST_OF: readonly BestOf[] = [3, 5];
export const DEFAULT_BEST_OF: BestOf = 3;
/** Plays of a round before a draw is settled by sudden death (docs/vision.md, mirror draws). */
export const MAX_ATTEMPTS = 3;

export type Side = 'a' | 'b';
/** A lineup of different balls, in order: `bestOf` of them, or a draft's size (ADR 0095). */
export type Lineup = readonly string[];

/**
 * How the order of each lineup is decided (ADR 0019):
 * - `blind`: each side sets its order without seeing the other's lineup (ADR 0017).
 * - `reveal` (ADR 0021, 0029): both lineups are revealed, then the sides take turns showing first.
 *   A seeded coin toss picks who shows first in round 1 while the other answers; in round 2 the
 *   other side shows first. Round 3 is the ball each side has left. Every choice is a pick,
 *   recorded in order.
 * - `showdown` (ADR 0035): both lineups are revealed. In round 1 both sides pick at the same time,
 *   neither seeing the other's pick (recorded A then B; a bot's pick never reads A's). In round 2
 *   the winner of round 1 shows first and the loser answers. Round 3 is the ball each side has left.
 *   It replaced "loser picks next" (ADR 0019), whose links now open the lineup step.
 */
export type Format = 'blind' | 'reveal' | 'showdown';
export const FORMATS: readonly Format[] = ['blind', 'reveal', 'showdown'];

/**
 * Who plays side B (ADR 0022):
 * - a bot, named by its id, whose lineup is what it picks from `lineupSeed` (the series seed, or
 *   the first series' seed after a rematch), so a verifier can recompute its lineup and picks;
 * - a player, whose lineup and picks are their own, so only their legality can be checked. Links
 *   can't express this; it is for a server that knows who played.
 */
export type Opponent =
  | { readonly kind: 'bot'; readonly bot: string; readonly lineupSeed: number }
  | { readonly kind: 'player' };

/** Everything that decides a series: replaying it needs nothing else. */
export interface SeriesSetup {
  /** The RULESET_VERSION it is played under (ADR 0022); 0 for a link from before versions. */
  readonly ruleset: number;
  readonly seed: number;
  /** The player's lineup (slot A in every round), in the order set before round 1. */
  readonly a: Lineup;
  /** The opponent's lineup (slot B). */
  readonly b: Lineup;
  readonly opponent: Opponent;
  /** Undefined is `blind`, the format every series had before ADR 0019. */
  readonly format?: Format;
  /** `reveal` and `showdown`: every pick made, both sides', in order. A replay takes them from here. */
  readonly picks?: readonly string[];
  /** Undefined is Best of 3, the only length before ADR 0048. */
  readonly bestOf?: BestOf;
  /**
   * How the lineups were made (ADR 0095): undefined is `blind`, each set without seeing the other's,
   * as every series before the draft. A `draft` names its size, and its lineups are each side's
   * picks in the order made (`draft.ts`).
   */
  readonly lineup?: LineupKind;
  /** A draft's balls per side (`lineup: 'draft'` only). */
  readonly draftSize?: DraftSize;
  /**
   * Ranked's round rules (ADR 0095), stored for later and refused today unless at their default:
   * undefined is off and one fight a round.
   */
  readonly showTwo?: boolean;
  readonly fightsPerRound?: FightsPerRound;
  /**
   * A server series' own seeds (ADR 0052): when given, nothing is derived from `seed`. A local
   * series and a link have none and derive every seed from `seed` (series-seeds.ts).
   */
  readonly seeds?: SeriesSeeds;
}

/** A pick made in a `reveal` or `showdown` series: `side` chose `ball` for round `round` (0-based). */
export interface PickRecord {
  readonly round: number;
  readonly side: Side;
  readonly ball: string;
}

/** How one play of a round ended. */
export type Outcome = Side | 'draw';

export interface RoundRecord {
  /** 0-based. */
  readonly round: number;
  readonly a: string;
  readonly b: string;
  /** The seed each play used, in order; more than one only after draws. */
  readonly seeds: readonly number[];
  readonly outcomes: readonly Outcome[];
  readonly winner: Side;
  /** True when every attempt drew and a seeded coin flip decided the round. */
  readonly suddenDeath: boolean;
}

export interface SeriesState {
  readonly setup: SeriesSetup;
  /** Finished rounds, in order. */
  readonly rounds: readonly RoundRecord[];
  /** Outcomes so far of the round in progress (only draws, since a win ends it). */
  readonly pending: readonly Outcome[];
  /** Set once a side has `winsNeededOf` round wins. */
  readonly winner: Side | undefined;
  /** Picks made so far (`reveal` and `showdown` series). */
  readonly picks: readonly PickRecord[];
}

/** The next match to play: which balls, which seed, and where it sits in the series. */
export interface NextMatch {
  readonly round: number;
  /** 0-based; above 0 only when replaying a drawn round. */
  readonly attempt: number;
  readonly seed: number;
  readonly a: string;
  readonly b: string;
}
