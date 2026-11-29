import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from './balls/index.ts';
import {
  draftOrder,
  draftSizeFor,
  draftSteps,
  draftTurn,
  firstDrafterOf,
  poolOf,
  recordDraftPick,
  startDraft,
  takenOf,
} from './draft.ts';
import { revealFirst } from './series-seeds.ts';

const ROSTER = [...BALL_LOOKUP.keys()];

describe('the draft order (ADR 0095)', () => {
  it('is a snake from the first drafter: A, B, B, A, A, B, ...', () => {
    expect(draftOrder('a', 3).join('')).toBe('abbaab');
    expect(draftOrder('b', 6).join('')).toBe('baabbaabbaab');
  });

  it('gives each side its size, whoever starts', () => {
    for (const size of [4, 6, 8]) {
      for (const first of ['a', 'b'] as const) {
        const order = draftOrder(first, size);
        expect(order.filter((side) => side === 'a')).toHaveLength(size);
        expect(order.filter((side) => side === 'b')).toHaveLength(size);
      }
    }
  });

  it('lets the side that does not show first in round 1 draft first', () => {
    for (const seed of [0, 1, 2, 3, 4, 5, 6, 7]) {
      expect(firstDrafterOf({ seed })).not.toBe(revealFirst(seed));
    }
    // A server series' own toss decides it, not the series seed.
    const tossA = [0, 1, 2, 3, 4, 5].find(
      (toss) => firstDrafterOf({ seed: 9, seeds: { rounds: [], toss } }) === 'a',
    );
    expect(tossA).toBeDefined();
  });

  it('draws one ball spare a series: 4 for Best of 3, 6 for Best of 5', () => {
    expect(draftSizeFor(3)).toBe(4);
    expect(draftSizeFor(5)).toBe(6);
  });
});

describe('a draft under way', () => {
  it('takes each ball out of the pool, so no ball is in both lineups', () => {
    let draft = startDraft('a', 6);
    for (let pick = 0; pick < 12; pick++) {
      const pool = poolOf(draft, ROSTER);
      expect(pool).not.toContain(takenOf(draft)[0]);
      draft = recordDraftPick(draft, pool[pick % pool.length] ?? '', ROSTER);
    }
    expect(draft.a).toHaveLength(6);
    expect(draft.b).toHaveLength(6);
    expect(new Set(takenOf(draft)).size).toBe(12);
    expect(draftTurn(draft)).toBeUndefined();
  });

  it('refuses a ball already taken, one not in the roster, and any pick once it is over', () => {
    const one = recordDraftPick(startDraft('a', 4), 'archer', ROSTER);
    expect(() => recordDraftPick(one, 'archer', ROSTER)).toThrow('not in the pool');
    expect(() => recordDraftPick(one, 'nobody', ROSTER)).toThrow('not in the pool');
    let draft = startDraft('b', 4);
    for (const ball of ROSTER.slice(0, 8)) draft = recordDraftPick(draft, ball, ROSTER);
    expect(() => recordDraftPick(draft, ROSTER[9] ?? '', ROSTER)).toThrow('over');
  });

  it('records each pick on the side due, in the snake', () => {
    let draft = startDraft('b', 4);
    const sides: string[] = [];
    for (const ball of ROSTER.slice(0, 8)) {
      sides.push(draftTurn(draft) ?? '');
      draft = recordDraftPick(draft, ball, ROSTER);
    }
    expect(sides.join('')).toBe('baabbaab');
    expect(draft.b).toEqual([ROSTER[0], ROSTER[3], ROSTER[4], ROSTER[7]]);
  });

  it('replays a finished draft from the two lineups alone', () => {
    let draft = startDraft('a', 4);
    for (const ball of ROSTER.slice(5, 13)) draft = recordDraftPick(draft, ball, ROSTER);
    const steps = draftSteps('a', draft.a, draft.b);
    expect(steps?.map((step) => step.ball)).toEqual(ROSTER.slice(5, 13));
    expect(draftSteps('a', draft.a, draft.b.slice(1))).toBeUndefined();
  });
});
