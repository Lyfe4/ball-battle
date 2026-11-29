import { describe, expect, it } from 'vitest';
import { standingOf } from '../sim/counter-map.ts';
import { countOf, threatsOf, versusAll } from './draft-hints.ts';

describe('the draft’s hints in full', () => {
  it('reads the chosen ball against each of theirs, in their order, from the counter map', () => {
    // Frost strongly beats the Speedster; the Speedster strongly loses to it (bot-levels.test.ts).
    const versus = versusAll('frost', ['speedster', 'frost']);
    expect(versus).toStrictEqual([
      { against: 'speedster', standing: 2 },
      { against: 'frost', standing: 0 },
    ]);
    expect(versusAll('speedster', ['frost'])).toStrictEqual([{ against: 'frost', standing: -2 }]);
  });

  it('counts what it beats, loses to and is even with', () => {
    expect(
      countOf([
        { against: 'x', standing: 2 },
        { against: 'y', standing: 1 },
        { against: 'z', standing: -1 },
        { against: 'w', standing: 0 },
      ]),
    ).toStrictEqual({ beats: 2, losesTo: 1, even: 1 });
    expect(countOf([])).toStrictEqual({ beats: 0, losesTo: 0, even: 0 });
  });

  it('marks each of theirs that beats one of the player’s, with the balls it beats', () => {
    expect(threatsOf(['speedster'], ['frost', 'speedster'])).toStrictEqual(
      new Map([['frost', ['speedster']]]),
    );
    expect(threatsOf([], ['frost']).size).toBe(0);
    // Only a ball of theirs favoured over one of the player's is a threat.
    const theirs = ['archer', 'titan', 'venom'];
    for (const [ball, beaten] of threatsOf(['frost', 'speedster'], theirs)) {
      expect(beaten.every((own) => standingOf(ball, own) > 0)).toBe(true);
    }
  });
});
