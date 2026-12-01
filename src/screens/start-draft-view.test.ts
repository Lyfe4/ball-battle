import { describe, expect, it } from 'vitest';
import { TOSS_FLIP_MS, TOSS_LEAD_MS, TOSS_READY_MS } from '../api/live.ts';
import { DRAFT_LEAD_MS, DRAFT_PICK_MS, type StartView } from '../api/start.ts';
import {
  autoPickOf,
  DRAFT_TOSS_READY_MS,
  draftStepViewOf,
  draftTossOf,
  isOlderDraft,
  nextDeadlineIn,
  nextPickOf,
  seatedDraft,
} from './start-draft-view.ts';

const T = 1_700_000_000_000;
const ROSTER = ['archer', 'brawler', 'frost', 'venom', 'titan', 'slime', 'thorns', 'vampire'];
const start = (over: Partial<StartView> = {}): StartView => ({
  id: 'start',
  you: 'b',
  format: 'reveal',
  bestOf: 3,
  they: 'Jo',
  deadline: T + 30_000,
  now: T,
  draft: [],
  seq: 0,
  locked: false,
  theirsLocked: false,
  seriesId: null,
  filled: [],
  missed: [],
  rematchOf: null,
  // A drafts first: a, b, b, a, a, b, b, a.
  drafted: { size: 4, first: 'a', picks: ['archer', 'frost'], auto: [], pickBy: T + 9_000 },
  ...over,
});

describe('the live draft from the player’s seat (ADR 0095 phase 2)', () => {
  it('puts the player’s picks on side A and the friend’s on B, whoever drafted first', () => {
    expect(seatedDraft(start())).toStrictEqual({
      first: 'b',
      size: 4,
      a: ['frost'],
      b: ['archer'],
    });
    expect(seatedDraft(start({ you: 'a' }))).toMatchObject({ first: 'a', a: ['archer'] });
    expect(seatedDraft(start({ drafted: null }))).toBeUndefined();
  });

  it('knows the player’s next pick number, and only on their turn', () => {
    expect(nextPickOf(start())).toBe(2);
    expect(nextPickOf(start({ you: 'a' }))).toBeUndefined();
    expect(nextPickOf(start({ seriesId: 'made' }))).toBeUndefined();
  });

  it('names the friend, the rules and the seconds, and suggests a ball only on the player’s turn', () => {
    const shown = draftStepViewOf(start({ rematchOf: 'old' }), 9, ROSTER);
    expect(shown).toMatchObject({
      them: { name: 'Jo', bot: false },
      rulesLine: 'Rematch, same rules · Best of 3 · Reveal · Draft',
      seconds: 9,
    });
    expect(ROSTER).toContain(shown?.suggestion);
    expect(draftStepViewOf(start({ you: 'a' }), 9, ROSTER)?.suggestion).toBeUndefined();
  });
});

describe('a pick the clock took for the player', () => {
  it('is the player’s latest auto pick, never the friend’s', () => {
    // A first: picks 0 (a), 1 (b), 2 (b), 3 (a). The player is B.
    const picks = ['archer', 'frost', 'venom', 'titan'];
    const drafted = (auto: number[]) =>
      start({ drafted: { size: 4, first: 'a', picks, auto, pickBy: T + 9_000 } });
    expect(autoPickOf(drafted([]))).toBeUndefined();
    expect(autoPickOf(drafted([0, 3])), 'the friend’s, not the player’s').toBeUndefined();
    expect(autoPickOf(drafted([1]))).toStrictEqual({ index: 1, ball: 'frost' });
    expect(autoPickOf(drafted([1, 2]))).toStrictEqual({ index: 2, ball: 'venom' });
    expect(draftStepViewOf(drafted([2]), 9, ROSTER)?.autoPick).toStrictEqual({
      index: 2,
      ball: 'venom',
    });
  });
});

describe('a read of the draft that lands late', () => {
  it('is older than the answer in hand when it has fewer picks of the same start', () => {
    const now = start();
    const behind = start({
      drafted: { size: 4, first: 'a', picks: ['archer'], auto: [], pickBy: T + 9_000 },
    });
    expect(isOlderDraft(now, behind)).toBe(true);
    expect(isOlderDraft(behind, now)).toBe(false);
    expect(isOlderDraft(now, start({ id: 'another' }))).toBe(false);
    expect(isOlderDraft(undefined, behind)).toBe(false);
  });
});

describe('the live draft’s coin toss', () => {
  it('flips on the server’s clock before the first pick, read before its extra time is up', () => {
    // The first pick is due DRAFT_LEAD_MS + DRAFT_PICK_MS after the start.
    const startedAt = T;
    const first = start({
      drafted: {
        size: 4,
        first: 'a',
        picks: [],
        auto: [],
        pickBy: startedAt + DRAFT_LEAD_MS + DRAFT_PICK_MS,
      },
    });
    const times = draftTossOf(first);
    expect(times?.flipAt).toBe(startedAt + DRAFT_TOSS_READY_MS);
    expect(times?.landAt).toBe(startedAt + DRAFT_TOSS_READY_MS + TOSS_FLIP_MS);
    expect(times?.doneAt).toBe(startedAt + DRAFT_LEAD_MS);
    // The live series' own toss lead and "Get ready" (ADR 0061).
    expect(DRAFT_LEAD_MS).toBe(TOSS_LEAD_MS);
    expect(DRAFT_TOSS_READY_MS).toBe(TOSS_READY_MS);
    expect(draftStepViewOf(first, 9, ROSTER, () => T)?.toss).toMatchObject({ key: 'start', times });
    // Once a pick is in, there is no toss.
    expect(draftTossOf(start())).toBeUndefined();
    expect(draftStepViewOf(start(), 9, ROSTER, () => T)?.toss).toBeUndefined();
  });
});

describe('the next moment the clock decides on a start (ADR 0099)', () => {
  it('is the pick clock while it comes before the lineups’ deadline', () => {
    expect(nextDeadlineIn(start(), T)).toBe(9_000);
  });

  it('is the pick clock once the lineups’ first deadline has passed mid-draft', () => {
    const drafting = start({
      deadline: T - 1_000,
      drafted: { ...draftedOf(), pickBy: T + 12_000 },
    });
    expect(nextDeadlineIn(drafting, T)).toBe(12_000);
  });

  it('is the lineups’ deadline for a start picked at once, and the latest when all are past', () => {
    expect(nextDeadlineIn(start({ drafted: null }), T)).toBe(30_000);
    expect(nextDeadlineIn(start({ deadline: T - 5_000 }), T + 10_000)).toBe(-1_000);
  });
});

function draftedOf() {
  const { drafted } = start();
  if (drafted === null) throw new Error('No draft');
  return drafted;
}
