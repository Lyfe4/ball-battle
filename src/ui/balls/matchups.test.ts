import { beforeAll, describe, expect, it } from 'vitest';
import { BALLS } from '../../sim/balls/index.ts';
import { COUNTER_MAP } from '../../sim/counter-map.ts';
import { COUNTER_REASONS } from './reasons/index.ts';
import { loadReasons } from './reasons.ts';
import {
  favouredOf,
  leanOf,
  matchupsOf,
  speedTrait,
  statShares,
  type MatchupLine,
} from './matchups.ts';

const ids = BALLS.map((ball) => ball.id);

// The reasons are a chunk of their own (ADR 0098): here before the lines are read.
beforeAll(() => loadReasons());

describe('matchups', () => {
  it('sorts every other ball into exactly one list, for every ball', () => {
    for (const id of ids) {
      const { strong, weak, even } = matchupsOf(id, ids);
      const all = [...strong, ...weak, ...even].map((line) => line.opponent);
      expect([...all].sort()).toStrictEqual(ids.filter((other) => other !== id).sort());
    }
  });

  it('reads each pair the same way from both sides', () => {
    for (const a of ids) {
      for (const b of ids) {
        if (a === b) continue;
        const flipped = { favoured: 'unfavoured', unfavoured: 'favoured', even: 'even' } as const;
        expect(leanOf(b, a)).toBe(flipped[leanOf(a, b)]);
      }
    }
  });

  it('gives a reason for every pair, so no matchup is shown unexplained', () => {
    for (const id of ids) {
      const { strong, weak, even } = matchupsOf(id, ids);
      for (const line of [...strong, ...weak, ...even]) expect(line.reason).not.toBe('');
    }
  });

  it('words every reason for players: no decision-record or file references', () => {
    for (const id of ids) {
      const { strong, weak, even } = matchupsOf(id, ids);
      for (const line of [...strong, ...weak, ...even]) {
        expect(line.reason).not.toMatch(/ADR|\.ts\b|scripts\//);
      }
    }
  });

  it('follows the map: the Brawler beats nobody and loses only to Thorns and the Golem', () => {
    const brawler = matchupsOf('brawler', ids);
    const strongly = (lines: readonly MatchupLine[]) =>
      lines.filter((line) => line.level === 'strong').map((line) => line.opponent);
    expect(strongly(brawler.strong)).toStrictEqual([]);
    expect([...strongly(brawler.weak)].sort()).toStrictEqual(['golem', 'thorns']);
    // Every pair as the map has it, whichever order it is asked in.
    for (const { x, y, intended } of COUNTER_MAP) {
      const favoured = intended === 'even' ? undefined : intended === 'x' ? x : y;
      expect([favouredOf(x, y), favouredOf(y, x)]).toStrictEqual([favoured, favoured]);
    }
    expect(favouredOf('storm', 'storm')).toBeUndefined();
  });

  it('scales stats against the roster’s best, so the best has a full bar', () => {
    for (const key of ['health', 'hit', 'speed'] as const) {
      const shares = BALLS.map((ball) => statShares(ball, BALLS)[key]);
      expect(Math.max(...shares)).toBe(1);
      expect(Math.min(...shares)).toBeGreaterThan(0);
    }
  });

  it('names speed only for the fastest and the slowest ball', () => {
    const traits = new Map(BALLS.map((ball) => [ball.id, speedTrait(ball, BALLS)]));
    expect(traits.get('speedster')).toBe('Fastest ball');
    expect(traits.get('frost')).toBe('Slowest ball');
    expect([...traits.values()].filter((trait) => trait !== undefined)).toHaveLength(2);
  });
});

describe('matchup wording', () => {
  // A counter is favoured, never certain: player text says "strong vs" and "weak vs", never that a
  // ball beats or loses to another (the manual's headings, the legend and the README follow suit).
  const certain = /\bbeats?\b|\bloses to\b|\bdefeats?\b/i;

  it('keeps certainty out of every counter-map reason', () => {
    for (const reason of Object.values(COUNTER_REASONS)) expect(reason).not.toMatch(certain);
  });

  it('keeps certainty out of every ball description', () => {
    for (const ball of BALLS) expect(ball.description).not.toMatch(certain);
  });
});
