import { describe, expect, it } from 'vitest';
import { favouredShare, picksFacts, picksNote } from './picks-text.ts';

describe('Your picks on Profile', () => {
  it('says the share of rounds favoured in whole percent, with what it is out of', () => {
    expect(favouredShare({ rounds: 48, favoured: 30 })).toBe('63%');
    expect(favouredShare({ rounds: 3, favoured: 0 })).toBe('0%');
    expect(picksFacts({ rounds: 1, favoured: 1 })).toStrictEqual([
      { value: '100%', label: 'Favoured' },
      { value: '1', label: 'Round' },
    ]);
  });

  it("says whose rounds: the account's everywhere, or this device's against the bot", () => {
    expect(picksNote({ rounds: 8, favoured: 5 }, 'account')).toBe(
      'Favoured in 63% of rounds. Every round you finished, online and against the bot, on every device.',
    );
    expect(picksNote({ rounds: 8, favoured: 5 }, 'device')).toBe(
      'Favoured in 63% of rounds. Rounds against the bot on this device; signed in, your online rounds count too.',
    );
  });
});
