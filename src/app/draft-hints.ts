// The draft's hints in full (ADR 0095 addendum of 2026-11-30), pure: how the ball the player has
// chosen does against each of their picks, said in one line, and which of their picks beat one of
// the player's own (a threat to cover). Read from the counter map's levels, as every mark is.
import { standingOf, type Standing } from '../sim/counter-map.ts';

/** The chosen ball against one of theirs. */
export interface Versus {
  readonly against: string;
  readonly standing: Standing;
}

/** The chosen ball against each of their picks, in their order. */
export const versusAll = (chosen: string, theirs: readonly string[]): readonly Versus[] =>
  theirs.map((against) => ({ against, standing: standingOf(chosen, against) }));

/** How many of theirs it beats and loses to (at either level); the rest are even. */
export interface VersusCount {
  readonly beats: number;
  readonly losesTo: number;
  readonly even: number;
}

export function countOf(versus: readonly Versus[]): VersusCount {
  const beats = versus.filter(({ standing }) => standing > 0).length;
  const losesTo = versus.filter(({ standing }) => standing < 0).length;
  return { beats, losesTo, even: versus.length - beats - losesTo };
}

/**
 * Their picks that beat one of the player's (at either level), each with the player's balls it
 * beats: what the player's next picks should cover.
 */
export function threatsOf(
  mine: readonly string[],
  theirs: readonly string[],
): ReadonlyMap<string, readonly string[]> {
  const threats = new Map<string, readonly string[]>();
  for (const ball of theirs) {
    const beaten = mine.filter((own) => standingOf(ball, own) > 0);
    if (beaten.length > 0) threats.set(ball, beaten);
  }
  return threats;
}
