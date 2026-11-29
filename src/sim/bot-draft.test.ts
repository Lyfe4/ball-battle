import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from './balls/index.ts';
import {
  botDraftPick,
  botDrafts,
  draftViewOf,
  draftWeights,
  easyDraft,
  hardDraft,
  isBotDraft,
  normalDraft,
  type DraftView,
} from './bot-draft.ts';
import { standingOf } from './counter-map.ts';
import { draftTurn, poolOf, recordDraftPick, startDraft, type DraftState } from './draft.ts';

const ROSTER = [...BALL_LOOKUP.keys()];
const LEVELS = ['easy', 'normal', 'hard'] as const;

/** A whole draft against `bot`: side A takes the first ball left each time. */
function draftAgainst(bot: string, seed: number, size = 6, first: 'a' | 'b' = 'a'): DraftState {
  let draft = startDraft(first, size);
  while (draftTurn(draft) !== undefined) {
    const view = draftViewOf(draft, ROSTER, seed);
    const ball = view === undefined ? poolOf(draft, ROSTER)[0] : botDraftPick(bot, view);
    draft = recordDraftPick(draft, ball ?? '', ROSTER);
  }
  return draft;
}

const view = (own: readonly string[], opponent: readonly string[]): DraftView => ({
  seed: 1,
  pick: own.length + opponent.length,
  own,
  opponent,
  pool: ROSTER.filter((id) => !own.includes(id) && !opponent.includes(id)),
});

/** Counters to `ball` in the roster: balls the map favours against it. */
const countersTo = (ball: string) => ROSTER.filter((id) => standingOf(id, ball) > 0);

describe('bot drafts (ADR 0095)', () => {
  it('only the three levels draft', () => {
    expect(LEVELS.every(botDrafts)).toBe(true);
    expect(botDrafts('random')).toBe(false);
    expect(() => draftWeights('random', view([], []))).toThrow("doesn't draft");
  });

  it('is deterministic with the seed and differs between seeds', () => {
    for (const bot of LEVELS) {
      expect(draftAgainst(bot, 11)).toEqual(draftAgainst(bot, 11));
    }
    const easy = new Set([1, 2, 3, 4, 5].map((seed) => draftAgainst('easy', seed).b.join()));
    expect(easy.size).toBeGreaterThan(1);
  });

  it('only ever takes a ball from the pool, at every level and either start', () => {
    for (const bot of LEVELS) {
      for (const first of ['a', 'b'] as const) {
        const draft = draftAgainst(bot, 3, 8, first);
        expect(new Set([...draft.a, ...draft.b]).size).toBe(16);
      }
    }
  });

  it('weights sum to 1 over balls in the pool', () => {
    const v = view(['archer'], ['vampire', 'frost']);
    for (const weights of [easyDraft(v), normalDraft(v), hardDraft(v)]) {
      expect(weights.reduce((sum, [, w]) => sum + w, 0)).toBeCloseTo(1, 12);
      expect(weights.every(([ball]) => v.pool.includes(ball))).toBe(true);
    }
  });

  it('Normal counters what it sees: its best weight is on a counter to their ball', () => {
    const theirs = ROSTER.find((id) => countersTo(id).length > 0) ?? '';
    const weights = normalDraft(view([], [theirs]));
    const top = Math.max(...weights.map(([, w]) => w));
    const favourite = weights.filter(([, w]) => w === top).map(([ball]) => ball);
    expect(favourite.every((ball) => standingOf(ball, theirs) > 0)).toBe(true);
  });

  it('Hard counters and covers: it takes a counter to their ball, never one they counter', () => {
    const theirs = ROSTER.find((id) => countersTo(id).length > 0) ?? '';
    const picks = hardDraft(view([], [theirs])).map(([ball]) => ball);
    expect(picks.every((ball) => standingOf(ball, theirs) > 0)).toBe(true);
  });

  it('Hard takes away the counters to its own balls when nothing of theirs is shown', () => {
    const mine = ROSTER.find((id) => countersTo(id).length > 0) ?? '';
    const picks = hardDraft(view([mine], [])).map(([ball]) => ball);
    expect(picks.some((ball) => countersTo(mine).includes(ball))).toBe(true);
  });

  it('Easy is close to random: every ball in the pool can be taken', () => {
    const weights = easyDraft(view([], ['archer']));
    expect(weights).toHaveLength(ROSTER.length - 1);
  });

  it('the levels counter more as they get harder (over many drafts)', () => {
    const countered = (bot: string) => {
      let hits = 0;
      for (let seed = 0; seed < 40; seed++) {
        const draft = draftAgainst(bot, seed);
        hits += draft.b.filter((ball) => draft.a.some((y) => standingOf(ball, y) > 0)).length;
      }
      return hits;
    };
    const [easy, normal, hard] = LEVELS.map(countered);
    expect(normal).toBeGreaterThan(easy ?? 0);
    expect(hard).toBeGreaterThanOrEqual(normal ?? 0);
  });

  it('a verifier recognises the bot draft and nothing else', () => {
    const draft = draftAgainst('hard', 21);
    expect(isBotDraft('hard', 'a', draft.a, draft.b, ROSTER, 21)).toBe(true);
    // Hard rarely ties, so another seed is a different draft only for a level that draws.
    const easy = draftAgainst('easy', 21);
    expect(isBotDraft('easy', 'a', easy.a, easy.b, ROSTER, 21)).toBe(true);
    expect(isBotDraft('easy', 'a', easy.a, easy.b, ROSTER, 22)).toBe(false);
    expect(isBotDraft('normal', 'a', draft.a, draft.b, ROSTER, 21)).toBe(
      draftAgainst('normal', 21).b.join() === draft.b.join(),
    );
    expect(isBotDraft('random', 'a', draft.a, draft.b, ROSTER, 21)).toBe(false);
    const swapped = [...draft.b.slice(1), draft.b[0] ?? ''];
    expect(isBotDraft('hard', 'a', draft.a, swapped, ROSTER, 21)).toBe(false);
  });
});
