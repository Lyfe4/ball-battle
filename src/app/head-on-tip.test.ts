import { describe, expect, it } from 'vitest';
import type { DamageEvent } from '../sim/types.ts';
import { HEAD_ON_SENTENCE, headOnBumpOf } from './head-on-tip.ts';

const bump = (more: Partial<DamageEvent>): DamageEvent => ({
  type: 'damage',
  tick: 10,
  targetId: 'ball-1',
  sourceId: 'ball-0',
  cause: 'contact',
  amount: 24,
  healthAfter: 50,
  multiplier: 0.95,
  survivedLethal: false,
  ...more,
});

describe('the head-on tip (ADR 0100)', () => {
  it('waits for a head-on bump of 20 or more', () => {
    expect(headOnBumpOf([bump({})])).toStrictEqual(bump({}));
    expect(headOnBumpOf([bump({ multiplier: 0.89 })])).toBeUndefined();
    expect(headOnBumpOf([bump({ amount: 19 })])).toBeUndefined();
  });

  it("never teaches it with a Jouster's lance or an ability's hit", () => {
    expect(headOnBumpOf([bump({ times: 3, amount: 33 })])).toBeUndefined();
    expect(headOnBumpOf([bump({ cause: 'ability', multiplier: 1 })])).toBeUndefined();
  });

  it('says the rule in one sentence', () => {
    expect(HEAD_ON_SENTENCE).toBe(
      'Head-on: a bump does full damage dead on, down to a quarter at a glance.',
    );
  });
});
