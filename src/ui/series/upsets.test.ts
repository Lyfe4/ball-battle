import { describe, expect, it } from 'vitest';
import { COUNTER_MAP } from '../../sim/counter-map.ts';
import { RULESET_VERSION } from '../../sim/ruleset.ts';
import type { RoundRecord, SeriesState, Side } from '../../sim/series.ts';
import {
  favouredLost,
  favouredSeriesSide,
  favouredSideOf,
  picksWereRight,
  roundUpset,
  seriesUpset,
} from './upsets.ts';

// Pairs read from the map itself, so the tests hold whatever a balance round moves.
const favouredEntry = COUNTER_MAP.find((entry) => entry.intended === 'x') ?? fail();
const evenEntry = COUNTER_MAP.find((entry) => entry.intended === 'even') ?? fail();
/** The favoured ball, and the ball it is favoured against. */
const [strong, weak] = [favouredEntry.x, favouredEntry.y];

function fail(): never {
  throw new Error('the counter map has no such entry');
}

const setup = { ruleset: RULESET_VERSION };

function round(
  index: number,
  a: string,
  b: string,
  winner: Side,
  suddenDeath = false,
): RoundRecord {
  return {
    round: index,
    a,
    b,
    seeds: [index + 1],
    outcomes: suddenDeath ? ['draw', 'draw', 'draw'] : [winner],
    winner,
    suddenDeath,
  };
}

function series(
  rounds: readonly RoundRecord[],
  winner: Side | undefined,
  ruleset = RULESET_VERSION,
) {
  return {
    setup: { ruleset, seed: 1, a: [], b: [], opponent: { kind: 'player' } },
    rounds,
    pending: [],
    winner,
    picks: [],
  } as unknown as SeriesState;
}

describe('a round upset', () => {
  it('is the less favoured ball winning, either slot', () => {
    expect(favouredSideOf({ a: strong, b: weak })).toBe('a');
    expect(favouredSideOf({ a: weak, b: strong })).toBe('b');
    expect(roundUpset(setup, round(0, weak, strong, 'a'))).toBe(true);
    expect(roundUpset(setup, round(0, strong, weak, 'b'))).toBe(true);
    expect(roundUpset(setup, round(0, strong, weak, 'a'))).toBe(false);
  });

  it('is never an even pair, a mirror or a sudden death', () => {
    expect(favouredSideOf({ a: evenEntry.x, b: evenEntry.y })).toBeUndefined();
    expect(roundUpset(setup, round(0, evenEntry.x, evenEntry.y, 'a'))).toBe(false);
    expect(roundUpset(setup, round(0, evenEntry.x, evenEntry.y, 'b'))).toBe(false);
    expect(roundUpset(setup, round(0, strong, strong, 'b'))).toBe(false);
    expect(roundUpset(setup, round(0, weak, strong, 'a', true))).toBe(false);
  });

  it('says nothing of another ruleset, whose map may differ', () => {
    expect(roundUpset({ ruleset: RULESET_VERSION - 1 }, round(0, weak, strong, 'a'))).toBe(false);
  });
});

describe('a series upset', () => {
  const favouredA = round(0, strong, weak, 'b');
  const favouredB = round(1, weak, strong, 'a');
  const even = round(2, evenEntry.x, evenEntry.y, 'b');

  it('is the side favoured in fewer rounds winning the series', () => {
    // A favoured in round 1, even after: A favoured overall, B won.
    const lost = series([favouredA, even, { ...even, round: 3 }], 'b');
    expect(favouredSeriesSide(lost)).toBe('a');
    expect(seriesUpset(lost)).toBe(true);
    expect(seriesUpset(series([favouredA, even], 'a'))).toBe(false);
  });

  it('counts sudden-death rounds: the picks were made', () => {
    const decided = series([round(0, strong, weak, 'b', true), even], 'b');
    expect(favouredSeriesSide(decided)).toBe('a');
    expect(seriesUpset(decided)).toBe(true);
  });

  it('is never a series favoured in as many rounds each, unfinished, or of another ruleset', () => {
    expect(favouredSeriesSide(series([favouredA, favouredB], 'b'))).toBeUndefined();
    expect(seriesUpset(series([favouredA, favouredB, even], 'b'))).toBe(false);
    expect(seriesUpset(series([favouredA], undefined))).toBe(false);
    expect(seriesUpset(series([favouredA, even], 'b', RULESET_VERSION - 1))).toBe(false);
  });

  it('tells the loser their picks were right, never the winner', () => {
    const lost = series([favouredA, even], 'b');
    expect(picksWereRight(lost, 'a')).toBe(true);
    expect(picksWereRight(lost, 'b')).toBe(false);
    // Favoured and won: nothing to say.
    expect(picksWereRight(series([favouredA, even], 'a'), 'a')).toBe(false);
    // Lost while the other side was favoured: no consolation the marks don't back.
    expect(picksWereRight(series([favouredB, even], 'b'), 'a')).toBe(false);
  });
});

describe('the player’s favoured ball losing (feedback 1, 8A)', () => {
  it('is an upset against the player’s side only', () => {
    expect(favouredLost(setup, round(0, strong, weak, 'b'))).toBe(true);
    expect(favouredLost(setup, round(0, weak, strong, 'a'))).toBe(false);
    expect(favouredLost(setup, round(0, strong, weak, 'a'))).toBe(false);
    expect(favouredLost(setup, round(0, weak, strong, 'a'), 'b')).toBe(true);
    expect(favouredLost(setup, round(0, evenEntry.x, evenEntry.y, 'b'))).toBe(false);
    expect(favouredLost(setup, round(0, strong, weak, 'b', true))).toBe(false);
  });
});
