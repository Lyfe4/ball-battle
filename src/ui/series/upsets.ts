// Upsets and fair losses (ADR 0024 addendum of 2026-11-29), read from the counter map's marks
// alone, never a measured rate: a round is an upset when the ball the map favours lost it, and a
// series when the side favoured in more of its rounds lost it. Pure, so every rule is a table test.
import { matchupOf } from '../../sim/counter-map.ts';
import { RULESET_VERSION } from '../../sim/ruleset.ts';
import type { RoundRecord, SeriesSetup, SeriesState, Side } from '../../sim/series.ts';

/**
 * The marks are today's counter map: they say something of a series only when it was played under
 * today's ruleset, since any change to the map's sides bumps it (CLAUDE.md, rulesets).
 */
export const marksApply = (setup: Pick<SeriesSetup, 'ruleset'>): boolean =>
  setup.ruleset === RULESET_VERSION;

/** The side whose ball the map favours in a round; undefined for an even pair or a mirror. */
export function favouredSideOf(round: Pick<RoundRecord, 'a' | 'b'>): Side | undefined {
  const matchup = matchupOf(round.a, round.b);
  if (matchup === undefined) return undefined;
  return matchup.favoured === round.a ? 'a' : 'b';
}

/**
 * The less favoured ball won the round. Sudden death never is one: a seeded coin decided it after
 * three draws, not the fight, so no ball beat the odds.
 */
export function roundUpset(setup: Pick<SeriesSetup, 'ruleset'>, round: RoundRecord): boolean {
  if (!marksApply(setup) || round.suddenDeath) return false;
  const favoured = favouredSideOf(round);
  return favoured !== undefined && round.winner !== favoured;
}

/**
 * The side favoured in more of the rounds played, by the marks of the balls that met; undefined
 * when both were favoured in as many (every round even included). Sudden-death rounds count here:
 * the picks were made, whatever decided the round.
 */
export function favouredSeriesSide(state: SeriesState): Side | undefined {
  if (!marksApply(state.setup)) return undefined;
  let lead = 0;
  for (const round of state.rounds) {
    const favoured = favouredSideOf(round);
    if (favoured !== undefined) lead += favoured === 'a' ? 1 : -1;
  }
  return lead > 0 ? 'a' : lead < 0 ? 'b' : undefined;
}

/** A series played out and won by the side favoured in fewer of its rounds. */
export function seriesUpset(state: SeriesState): boolean {
  const favoured = favouredSeriesSide(state);
  return state.winner !== undefined && favoured !== undefined && state.winner !== favoured;
}

/** `you` lost a series in which your picks were favoured in more rounds than theirs. */
export function picksWereRight(state: SeriesState, you: Side): boolean {
  return seriesUpset(state) && state.winner !== you;
}

/** The player's ball (`you`), favoured by the map, lost the round: an upset against them (8A). */
export function favouredLost(
  setup: Pick<SeriesSetup, 'ruleset'>,
  round: RoundRecord,
  you: Side = 'a',
): boolean {
  return roundUpset(setup, round) && favouredSideOf(round) === you;
}
