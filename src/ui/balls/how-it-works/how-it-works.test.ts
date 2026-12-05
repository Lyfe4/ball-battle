import { describe, expect, it } from 'vitest';
import { BALLS } from '../../../sim/balls/index.ts';
import { howItWorksOf } from './index.ts';

describe('How it works (ADR 0049)', () => {
  it('is written for every ball, in a few short lines', () => {
    for (const ball of BALLS) {
      const rules = howItWorksOf(ball.id);
      expect({ ball: ball.id, lines: rules.length > 0 && rules.length <= 3 }).toStrictEqual({
        ball: ball.id,
        lines: true,
      });
      for (const rule of rules) expect(rule.length, `${ball.id}: ${rule}`).toBeLessThanOrEqual(150);
    }
  });

  it('has none for an id outside the roster', () => {
    expect(howItWorksOf('no-such-ball')).toStrictEqual([]);
  });
});
