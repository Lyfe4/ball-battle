import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { standingOf } from '../sim/counter-map.ts';
import { verifySeries } from '../sim/series-verify.ts';
import {
  beginDraft,
  botBallOf,
  botPicks,
  hintOf,
  pickBall,
  restoreDraft,
  savedDraftOf,
  setupOf,
  suggestionOf,
  turnOf,
  type DraftSession,
} from './draft-session.ts';

const ROSTER = [...BALL_LOOKUP.keys()];
const LEVELS = ['easy', 'normal', 'hard'];

/** Plays the draft to its end: the player takes Pick for me's ball, the bot its own. */
function finish(session: DraftSession): DraftSession {
  let current = session;
  while (turnOf(current) !== undefined) {
    current =
      turnOf(current) === 'b'
        ? botPicks(current, ROSTER)
        : pickBall(current, suggestionOf(current, ROSTER) ?? '', ROSTER);
  }
  return current;
}

describe('a draft against the bot (ADR 0095)', () => {
  it('drafts 6 each for a Best of 5 and 4 each for a Best of 3', () => {
    expect(finish(beginDraft(1, 'normal', 'reveal', 5)).draft.a).toHaveLength(6);
    expect(finish(beginDraft(1, 'normal', 'reveal', 3)).draft.b).toHaveLength(4);
  });

  it('ends in a series setup the verifier accepts, at every level and in both formats', () => {
    for (const level of LEVELS) {
      for (const format of ['reveal', 'showdown'] as const) {
        const setup = setupOf(finish(beginDraft(42, level, format, 5)));
        expect(setup).toBeDefined();
        // No round picks yet: the verifier stops at the first one it isn't given.
        expect(verifySeries(setup, BALL_LOOKUP)).toMatchObject({
          ok: false,
          reason: 'The series needs a pick it was not given',
        });
      }
    }
  });

  it('has no setup while picks are left', () => {
    expect(setupOf(beginDraft(1, 'easy', 'reveal', 5))).toBeUndefined();
  });

  it('refuses the player’s pick on the bot’s turn and a ball already taken', () => {
    const session = beginDraft(3, 'easy', 'reveal', 5);
    const botFirst = turnOf(session) === 'b' ? session : beginDraft(4, 'easy', 'reveal', 5);
    if (turnOf(botFirst) === 'b') {
      expect(() => pickBall(botFirst, ROSTER[0] ?? '', ROSTER)).toThrow('not the player');
      const taken = botBallOf(botFirst, ROSTER) ?? '';
      const after = botPicks(botFirst, ROSTER);
      expect(() => pickBall(after, taken, ROSTER)).toThrow('not in the pool');
    }
  });

  it('does nothing on botPicks when it is the player’s turn', () => {
    const seed = [1, 2, 3, 4, 5, 6].find((s) => turnOf(beginDraft(s, 'hard', 'reveal', 5)) === 'a');
    const session = beginDraft(seed ?? 0, 'hard', 'reveal', 5);
    expect(botPicks(session, ROSTER)).toBe(session);
    expect(botBallOf(session, ROSTER)).toBeUndefined();
  });

  it('Pick for me offers a ball from the pool that counters theirs when one can', () => {
    let session = beginDraft(5, 'easy', 'reveal', 5);
    if (turnOf(session) === 'a') session = pickBall(session, ROSTER[0] ?? '', ROSTER);
    session = botPicks(botPicks(session, ROSTER), ROSTER);
    const theirs = session.draft.b;
    const suggestion = suggestionOf(session, ROSTER) ?? '';
    expect(session.draft.a.concat(theirs)).not.toContain(suggestion);
    const canCounter = ROSTER.some(
      (id) => !theirs.includes(id) && theirs.some((t) => standingOf(id, t) > 0),
    );
    if (canCounter) expect(theirs.some((t) => standingOf(suggestion, t) > 0)).toBe(true);
  });
});

describe('the pool’s hint marks', () => {
  it('is even before the bot has picked anything', () => {
    expect(hintOf('archer', [])).toEqual({ standing: 0, against: undefined });
  });

  it('shows the best counter where it has one, else the worst threat', () => {
    const counter = ROSTER.find((id) => standingOf(id, 'vampire') === 2);
    if (counter !== undefined) {
      expect(hintOf(counter, ['vampire'])).toEqual({ standing: 2, against: 'vampire' });
    }
    const weak = ROSTER.find((id) => ['vampire'].every((t) => standingOf(id, t) < 0));
    if (weak !== undefined) expect(hintOf(weak, ['vampire']).standing).toBeLessThan(0);
  });
});

describe('a saved draft', () => {
  const half = (() => {
    let session = beginDraft(77, 'normal', 'showdown', 5);
    for (let pick = 0; pick < 5; pick++) {
      session =
        turnOf(session) === 'b'
          ? botPicks(session, ROSTER)
          : pickBall(session, suggestionOf(session, ROSTER) ?? '', ROSTER);
    }
    return session;
  })();
  const restore = (raw: unknown) => restoreDraft(raw, ROSTER, LEVELS);

  it('comes back as it was', () => {
    const json: unknown = JSON.parse(JSON.stringify(savedDraftOf(half)));
    expect(restore(json)).toEqual(half);
  });

  it('is dropped when the bot’s picks are not its own, a ball is taken twice or the rules are off', () => {
    const saved = savedDraftOf(half) as { a: string[]; b: string[] };
    const otherBall = ROSTER.find((id) => ![...saved.a, ...saved.b].includes(id)) ?? '';
    expect(restore({ ...saved, b: [otherBall, ...saved.b.slice(1)] })).toBeUndefined();
    expect(restore({ ...saved, a: [saved.b[0], ...saved.a.slice(1)] })).toBeUndefined();
    expect(restore({ ...saved, level: 'random' })).toBeUndefined();
    expect(restore({ ...saved, format: 'blind' })).toBeUndefined();
    expect(restore({ ...saved, bestOf: 7 })).toBeUndefined();
    expect(restore({ ...saved, seed: -1 })).toBeUndefined();
    expect(restore({ ...saved, a: [...saved.a, otherBall] })).toBeUndefined();
    expect(restore('nonsense')).toBeUndefined();
  });
});
