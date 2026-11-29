import { describe, expect, it } from 'vitest';
import { autoPickLine, draftTossWords, threatSpoken, versusLine } from './draft-text.ts';

const BOT = { name: 'Normal bot', bot: true };
const JO = { name: 'Jo', bot: false };

describe('the draft’s words', () => {
  it('says the chosen ball against theirs in one line', () => {
    expect(versusLine(undefined, undefined, 0)).toBe('Marks show once they pick');
    expect(versusLine(undefined, undefined, 2)).toBe('Tap a ball to compare it with theirs');
    expect(versusLine('Frost', { beats: 0, losesTo: 0, even: 0 }, 0)).toBe(
      'Frost: nothing of theirs to face yet',
    );
    expect(versusLine('Frost', { beats: 2, losesTo: 1, even: 0 }, 3)).toBe(
      'Frost beats 2 of theirs · loses to 1',
    );
    expect(versusLine('Frost', { beats: 1, losesTo: 0, even: 2 }, 3)).toBe(
      'Frost beats 1 of theirs',
    );
    expect(versusLine('Frost', { beats: 0, losesTo: 2, even: 1 }, 3)).toBe(
      'Frost loses to 2 of theirs',
    );
    expect(versusLine('Frost', { beats: 0, losesTo: 0, even: 3 }, 3)).toBe(
      'Frost is even with all of theirs',
    );
  });

  it('names what a threat beats', () => {
    expect(threatSpoken('Kraken', ['Frost'])).toBe('Kraken, beats your Frost');
    expect(threatSpoken('Kraken', ['Frost', 'Titan', 'Archer'])).toBe(
      'Kraken, beats your Frost, Titan and Archer',
    );
  });

  it('says who picks first, and so who shows first in round 1', () => {
    expect(draftTossWords('ready', true, BOT)).toBe('Get ready');
    expect(draftTossWords('flipping', false, BOT)).toBe('Coin toss…');
    expect(draftTossWords('landed', true, BOT)).toBe('You pick first');
    expect(draftTossWords('landed', false, BOT)).toBe(
      'Bot picks first, so you show first in round 1',
    );
    expect(draftTossWords('landed', false, JO)).toBe(
      'Jo picks first, so you show first in round 1',
    );
  });

  it('tells the player of a pick the clock took', () => {
    expect(autoPickLine('Frost')).toBe('Time’s up: picked Frost for you');
    expect(autoPickLine('Frost', 9)).toBe('Time’s up: picked Frost for you · 9 s');
  });
});
