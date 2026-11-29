import { describe, expect, it } from 'vitest';
import { COUNTER_MAP } from '../sim/counter-map.ts';
import { RULESET_VERSION } from '../sim/ruleset.ts';
import type { RoundRecord, SeriesState, Side } from '../sim/series.ts';
import {
  countRounds,
  PICK_TALLY_STORAGE_KEY,
  pickTally,
  REMEMBERED_ROUNDS,
  roundCounter,
  type TallyStorage,
} from './pick-tally.ts';

const entry = COUNTER_MAP.find((pair) => pair.intended === 'x') ?? fail();
const even = COUNTER_MAP.find((pair) => pair.intended === 'even') ?? fail();
const [strong, weak] = [entry.x, entry.y];

function fail(): never {
  throw new Error('the counter map has no such entry');
}

function memory(): TallyStorage & { readonly items: Map<string, string>; writes: number } {
  const items = new Map<string, string>();
  const store = Object.assign(
    () => ({
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.writes += 1;
        items.set(key, value);
      },
    }),
    { items, writes: 0 },
  );
  return store;
}

const round = (index: number, a: string, b: string, seed: number): RoundRecord => ({
  round: index,
  a,
  b,
  seeds: [seed],
  outcomes: ['a'],
  winner: 'a',
  suddenDeath: false,
});

const series = (rounds: readonly RoundRecord[], ruleset = RULESET_VERSION) =>
  ({
    setup: { ruleset, seed: 1, a: [], b: [], opponent: { kind: 'player' } },
    rounds,
    pending: [],
    winner: undefined,
    picks: [],
  }) as unknown as SeriesState;

describe('the picks tally', () => {
  it('counts each round once, favoured from the side given', () => {
    const storage = memory();
    const first = round(0, strong, weak, 11);
    const second = round(1, even.x, even.y, 12);
    countRounds(storage, series([first]), 'a');
    expect(pickTally(storage)).toStrictEqual({ rounds: 1, favoured: 1 });
    // The same series again with a round more (a redraw, a reload, Watch again): only the new one.
    countRounds(storage, series([first, second]), 'a');
    countRounds(storage, series([first, second]), 'a');
    expect(pickTally(storage)).toStrictEqual({ rounds: 2, favoured: 1 });
    // Another series: the player on side B, sent the less favoured ball.
    const other: Side = 'b';
    countRounds(storage, series([round(0, strong, weak, 99)]), other);
    expect(pickTally(storage)).toStrictEqual({ rounds: 3, favoured: 1 });
  });

  it('knows a round by its seeds, so a rematch counts and a replayed link does not', () => {
    const storage = memory();
    countRounds(storage, series([round(0, strong, weak, 5)]), 'a');
    countRounds(storage, series([round(0, strong, weak, 5)]), 'a');
    countRounds(storage, series([round(0, strong, weak, 6)]), 'a');
    expect(pickTally(storage)).toStrictEqual({ rounds: 2, favoured: 2 });
  });

  it('counts nothing of another ruleset, whose marks may differ', () => {
    const storage = memory();
    countRounds(storage, series([round(0, strong, weak, 5)], RULESET_VERSION - 1), 'a');
    expect(pickTally(storage)).toStrictEqual({ rounds: 0, favoured: 0 });
  });

  it('keeps the newest round keys only, and reads damaged storage as empty', () => {
    const storage = memory();
    const many = Array.from({ length: REMEMBERED_ROUNDS + 5 }, (_, i) =>
      round(i, strong, weak, 1000 + i),
    );
    countRounds(storage, series(many), 'a');
    const stored = JSON.parse(storage.items.get(PICK_TALLY_STORAGE_KEY) ?? '{}') as {
      seen: string[];
    };
    expect(stored.seen).toHaveLength(REMEMBERED_ROUNDS);
    expect(pickTally(storage).rounds).toBe(REMEMBERED_ROUNDS + 5);
    storage.items.set(PICK_TALLY_STORAGE_KEY, '{"rounds":2,"favoured":3,"seen":[]}');
    expect(pickTally(storage)).toStrictEqual({ rounds: 0, favoured: 0 });
    storage.items.set(PICK_TALLY_STORAGE_KEY, 'not json');
    expect(pickTally(storage)).toStrictEqual({ rounds: 0, favoured: 0 });
  });

  it('survives storage that throws', () => {
    const broken: TallyStorage = () => {
      throw new Error('blocked');
    };
    expect(() => {
      countRounds(broken, series([round(0, strong, weak, 5)]), 'a');
    }).not.toThrow();
    expect(pickTally(broken)).toStrictEqual({ rounds: 0, favoured: 0 });
  });

  it('reads storage from a redrawing screen only when a round is new', () => {
    const storage = memory();
    const count = roundCounter(storage);
    const state = series([round(0, strong, weak, 5)]);
    for (let frame = 0; frame < 5; frame += 1) count(state, 'a');
    count(series([]), 'a');
    expect(storage.writes).toBe(1);
    expect(pickTally(storage)).toStrictEqual({ rounds: 1, favoured: 1 });
  });
});
