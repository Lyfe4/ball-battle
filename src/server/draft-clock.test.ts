import { describe, expect, it } from 'vitest';
import { DRAFT_PICK_MS } from '../api/start.ts';
import type { Side } from '../sim/index.ts';
import { arrivalMissed, draftDue, lineupsOf, settleDraft, type DraftFacts } from './draft-clock.ts';

const ROSTER = ['archer', 'brawler', 'frost', 'venom', 'titan', 'slime', 'thorns', 'vampire'];
/** The snake for 4 balls a side from A (`draftOrder`). */
const order: readonly Side[] = ['a', 'b', 'b', 'a', 'a', 'b', 'b', 'a'];
const both = { a: true, b: true };
const facts = (over: Partial<DraftFacts> = {}): DraftFacts => ({
  order,
  picks: [],
  auto: [],
  pickBy: 10_000,
  arriveBy: 30_000,
  opened: both,
  now: 5_000,
  ...over,
});
/** Pick i's seed: the first ball left, then the second, ... (seed / 2^32 below 1/8 = the first). */
const firstLeft = () => 0;

describe('the live draft’s clock (ADR 0095 phase 2)', () => {
  it('decides nothing before the pick runs out', () => {
    const settled = settleDraft(facts(), ROSTER, firstLeft);
    expect(settled).toEqual({ picks: [], auto: [], pickBy: 10_000, done: false });
    expect(draftDue({ ...facts(), total: 8 })).toBe(false);
  });

  it('takes a pick that ran out at random as of its deadline, and starts the next from it', () => {
    const now = 10_000 + DRAFT_PICK_MS + 1;
    expect(draftDue({ ...facts({ now }), total: 8 })).toBe(true);
    const settled = settleDraft(facts({ now }), ROSTER, firstLeft);
    // Two deadlines passed: the first pick's and the second's (DRAFT_PICK_MS after it), never more.
    expect(settled.picks).toEqual(['archer', 'brawler']);
    expect(settled.auto).toEqual([0, 1]);
    expect(settled.pickBy).toBe(10_000 + 2 * DRAFT_PICK_MS);
    expect(settled.done).toBe(false);
  });

  it('takes the same ball on every host: the seed, never a host’s random', () => {
    const seedOf = (index: number) => (index * 0x2000_0000 + 7) >>> 0;
    const now = 10_000;
    const one = settleDraft(facts({ now }), ROSTER, seedOf);
    expect(settleDraft(facts({ now }), ROSTER, seedOf)).toEqual(one);
  });

  it('never takes a ball already taken', () => {
    const picks = ['archer', 'brawler', 'frost'];
    const settled = settleDraft(facts({ picks, now: 10_000 }), ROSTER, firstLeft);
    expect(settled.picks).toEqual([...picks, 'venom']);
    expect(settled.auto).toEqual([3]);
  });

  it('catches up a whole draft nobody read, and is done', () => {
    const settled = settleDraft(facts({ now: 1_000_000 }), ROSTER, firstLeft);
    expect(settled.picks).toHaveLength(8);
    expect(new Set(settled.picks).size).toBe(8);
    expect(settled.done).toBe(true);
  });

  it('finishes the draft at once when a player never opened it by the arrival deadline', () => {
    const opened = { a: true, b: false };
    expect(arrivalMissed({ arriveBy: 30_000, opened, now: 29_999 })).toBe(false);
    expect(arrivalMissed({ arriveBy: 30_000, opened, now: 30_000 })).toBe(true);
    const picks = ['archer'];
    const settled = settleDraft(
      facts({ picks, opened, now: 30_000, pickBy: 40_000 }),
      ROSTER,
      firstLeft,
    );
    expect(settled.done).toBe(true);
    expect(settled.picks).toHaveLength(8);
    expect(settled.auto).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('keeps going past the arrival deadline when both opened', () => {
    expect(draftDue({ ...facts({ now: 31_000, pickBy: 40_000 }), total: 8 })).toBe(false);
  });

  it('gives each side its picks in order: the snake from who drafts first', () => {
    // a, b, b, a, a, b, b, a
    const picks = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'];
    expect(lineupsOf(order, picks)).toEqual({
      a: ['p0', 'p3', 'p4', 'p7'],
      b: ['p1', 'p2', 'p5', 'p6'],
    });
  });
});
