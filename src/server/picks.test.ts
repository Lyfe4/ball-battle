import { describe, expect, it } from 'vitest';
import { RULESET_VERSION } from './current-ruleset.ts';
import { onlinePicks, onlinePicksOf, rulesetMarks, type PlayedPair } from './picks.ts';

const marks = (ruleset: number) =>
  new Map(ruleset === 1 ? [['archer|brawler', 'archer']] : [['archer|brawler', 'brawler']]);

const pair = (over: Partial<PlayedPair>): PlayedPair => ({
  ruleset: 1,
  you: 'a',
  a: 'archer',
  b: 'brawler',
  rounds: 1,
  ...over,
});

describe('"Your picks" from online rounds (ADR 0102)', () => {
  it("counts a round favoured when the player's own ball is the map's, from either side", () => {
    expect(onlinePicks([pair({})], marks)).toEqual({ rounds: 1, favoured: 1 });
    expect(onlinePicks([pair({ you: 'b' })], marks)).toEqual({ rounds: 1, favoured: 0 });
    expect(onlinePicks([pair({ a: 'brawler', b: 'archer', you: 'b' })], marks)).toEqual({
      rounds: 1,
      favoured: 1,
    });
  });

  it("reads each series' own ruleset", () => {
    expect(onlinePicks([pair({ ruleset: 2, rounds: 3 })], marks)).toEqual({
      rounds: 3,
      favoured: 0,
    });
    expect(
      onlinePicks([pair({ rounds: 2 }), pair({ ruleset: 2, you: 'b', rounds: 5 })], marks),
    ).toEqual({ rounds: 7, favoured: 7 });
  });

  it('counts an even pairing and a mirror as rounds, never favoured', () => {
    expect(onlinePicks([pair({ b: 'venom' }), pair({ b: 'archer' })], marks)).toEqual({
      rounds: 2,
      favoured: 0,
    });
  });

  it("reads today's marks from the frozen folder, and refuses a ruleset without them", async () => {
    const today = await rulesetMarks(RULESET_VERSION);
    expect(today.size).toBeGreaterThan(100);
    await expect(onlinePicksOf([pair({ ruleset: 9999 })])).rejects.toThrow(/9999/);
    expect(await onlinePicksOf([])).toEqual({ rounds: 0, favoured: 0 });
  });
});
