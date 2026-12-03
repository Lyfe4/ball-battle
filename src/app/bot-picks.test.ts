import { describe, expect, it } from 'vitest';
import type { RoundRecord, Side } from '../sim/series.ts';
import { BOT_PICKS_STORAGE_KEY, createBotPicks, type BotPicksStorage } from './bot-picks.ts';

function memory() {
  const store = new Map<string, string>();
  const storage: BotPicksStorage = () => ({
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  });
  return { storage, store };
}

const throwing: BotPicksStorage = () => {
  throw new Error('blocked');
};

/** Rounds whose favoured side is their `a` ball's name: 'a', 'b' or '-' for even. */
const rounds = (...favoured: string[]) =>
  favoured.map((side, index) => ({ round: index, a: side, b: 'x' }) as unknown as RoundRecord);
const favouredOf = (round: RoundRecord): Side | undefined =>
  round.a === 'a' || round.a === 'b' ? round.a : undefined;

const ids = () => {
  let n = 0;
  return () => `id-${String((n += 1))}`;
};

describe('Your picks against the bot, on this device (ADR 0102)', () => {
  it('counts a decided series once per seed, from the player’s side', () => {
    const picks = createBotPicks(memory().storage, ids());
    picks.count(7, rounds('a', 'b', '-'), 'a', favouredOf);
    picks.count(7, rounds('a', 'b', '-'), 'a', favouredOf);
    picks.count(8, rounds('a', 'a'), 'a', favouredOf);
    expect(picks.unsent()).toStrictEqual({
      device: 'id-1',
      series: 2,
      rounds: 5,
      favoured: 3,
      first: true,
    });
    expect(picks.lifetime()).toStrictEqual({ rounds: 5, favoured: 3 });
  });

  it('counts nothing without a round, and nothing at all where storage throws', () => {
    const { storage, store } = memory();
    const picks = createBotPicks(storage, ids());
    picks.count(1, [], 'a', favouredOf);
    expect(store.size).toBe(0);
    const blocked = createBotPicks(throwing, ids());
    blocked.count(1, rounds('a'), 'a', favouredOf);
    expect([blocked.unsent(), blocked.lifetime()]).toStrictEqual([
      undefined,
      { rounds: 0, favoured: 0 },
    ]);
  });

  it('sends until acknowledged, and an older answer never takes it back', () => {
    const picks = createBotPicks(memory().storage, ids());
    picks.count(1, rounds('a', 'b'), 'a', favouredOf);
    const first = picks.unsent();
    picks.count(2, rounds('a'), 'a', favouredOf);
    const second = picks.unsent();
    if (first === undefined || second === undefined) throw new Error('nothing to send');
    picks.answered(second, 'ok');
    expect(picks.unsent()).toBeUndefined();
    expect(picks.unacknowledged()).toStrictEqual({ rounds: 0, favoured: 0 });
    // The first write's answer arriving late changes nothing.
    picks.answered(first, 'ok');
    expect(picks.unsent()).toBeUndefined();
    picks.count(3, rounds('b'), 'a', favouredOf);
    expect(picks.unsent()).toStrictEqual({ ...second, series: 3, rounds: 4, first: false });
    expect(picks.unacknowledged()).toStrictEqual({ rounds: 1, favoured: 0 });
  });

  it('moves only what was never acknowledged to a new id once folded away', () => {
    const picks = createBotPicks(memory().storage, ids());
    picks.count(1, rounds('a', 'a'), 'a', favouredOf);
    const acked = picks.unsent();
    if (acked === undefined) throw new Error('nothing to send');
    picks.answered(acked, 'ok');
    picks.count(2, rounds('a', 'b', 'b'), 'a', favouredOf);
    const refused = picks.unsent();
    if (refused === undefined) throw new Error('nothing to send');
    picks.answered(refused, 'unknown');
    expect(picks.unsent()).toStrictEqual({
      device: 'id-2',
      series: 1,
      rounds: 3,
      favoured: 1,
      first: true,
    });
    // Every round this device counted, whichever id.
    expect(picks.lifetime()).toStrictEqual({ rounds: 5, favoured: 3 });
    // An answer for the old id after the move changes nothing.
    picks.answered(refused, 'ok');
    expect(picks.unsent()?.device).toBe('id-2');
  });

  it('starts afresh from storage it can’t read', () => {
    const { storage, store } = memory();
    const good = {
      device: 'd',
      series: 2,
      rounds: 3,
      favoured: 1,
      acked: { series: 1, rounds: 1, favoured: 1 },
      lifetime: { rounds: 3, favoured: 1 },
      counted: [7, 8],
    };
    store.set(BOT_PICKS_STORAGE_KEY, JSON.stringify(good));
    expect(createBotPicks(storage, ids()).unacknowledged()).toStrictEqual({
      rounds: 2,
      favoured: 0,
    });
    for (const broken of [
      '{"series":-1}',
      'null',
      '7',
      '"text"',
      '{not json',
      JSON.stringify({ ...good, device: 1 }),
      JSON.stringify({ ...good, favoured: 4 }),
      JSON.stringify({ ...good, rounds: 2.5 }),
      JSON.stringify({ ...good, acked: { series: 3, rounds: 3, favoured: 1 } }),
      JSON.stringify({ ...good, acked: undefined }),
      JSON.stringify({ ...good, lifetime: { rounds: 1, favoured: 2 } }),
      JSON.stringify({ ...good, counted: ['7'] }),
    ]) {
      store.set(BOT_PICKS_STORAGE_KEY, broken);
      const picks = createBotPicks(storage, ids());
      expect(picks.unsent(), broken).toBeUndefined();
      picks.count(1, rounds('a'), 'a', favouredOf);
      expect(picks.unsent(), broken).toMatchObject({ device: 'id-1', series: 1, first: true });
    }
  });
});
