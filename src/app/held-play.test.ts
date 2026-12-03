import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { RULESET_VERSION } from '../sim/ruleset.ts';
import { startSeries } from '../sim/series.ts';
import {
  beginDraft,
  botPicks,
  isHeldDraft,
  pickBall,
  suggestionOf,
  turnOf,
} from './draft-session.ts';
import { heldPlayOf } from './held-play.ts';

const ROSTER = [...BALL_LOOKUP.keys()];

/** One pick made, whoever's turn came first. */
function onePick(seed: number) {
  const fresh = beginDraft(seed, 'normal', 'reveal', 5);
  return turnOf(fresh) === 'b'
    ? botPicks(fresh, ROSTER)
    : pickBall(fresh, suggestionOf(fresh, ROSTER) ?? '', ROSTER);
}

describe('what home’s Play carries on with (feedback 1, 3A)', () => {
  it('holds a draft once a pick is made, and not once its last pick is in', () => {
    expect(isHeldDraft(beginDraft(1, 'normal', 'reveal', 5))).toBe(false);
    expect(isHeldDraft(onePick(1))).toBe(true);
    let current = onePick(2);
    while (turnOf(current) !== undefined) {
      current =
        turnOf(current) === 'b'
          ? botPicks(current, ROSTER)
          : pickBall(current, suggestionOf(current, ROSTER) ?? '', ROSTER);
    }
    expect(isHeldDraft(current)).toBe(false);
  });

  it('carries on with a held series first, else the draft, else nothing', () => {
    const series = startSeries({
      ruleset: RULESET_VERSION,
      opponent: { kind: 'bot', bot: 'normal', lineupSeed: 1 },
      seed: 1,
      a: ['speedster', 'vampire', 'archer'],
      b: ['storm', 'frost', 'quake'],
    });
    const draft = onePick(1);
    expect(heldPlayOf(series, draft)).toStrictEqual({ kind: 'series', state: series });
    expect(heldPlayOf(undefined, draft)).toStrictEqual({ kind: 'draft', session: draft });
    expect(heldPlayOf(undefined, undefined)).toBeUndefined();
  });
});
