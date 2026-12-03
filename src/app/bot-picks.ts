// "Your picks" against the bot (ADR 0102): bot series never reach the server (ADR 0088), so each
// device counts the ones it finishes and keeps running totals under a random id it made. Its
// progress writes carry them (progress-sync.ts); the server keeps each device's highest, so a series
// is known by (this id, its number here) and a double send, a retry or an answer out of order
// counts once. Online rounds are counted by the server from the series themselves.
//
// A series counts once: when it is decided on this page, played here (never a replayed link), by
// today's marks, and never again for the same seed. Storage can be missing or throw (private
// windows); then nothing is counted.
import type { DeviceTally } from '../api/progress.ts';
import type { PickCounts } from '../api/record.ts';
import type { RoundRecord, Side } from '../sim/series.ts';

export const BOT_PICKS_STORAGE_KEY = 'ballbattle.botPicks';
/** Series seeds remembered as counted, newest last. */
export const REMEMBERED_SERIES = 100;

export type BotPicksStorage = () => Pick<Storage, 'getItem' | 'setItem'>;

interface Totals {
  readonly series: number;
  readonly rounds: number;
  readonly favoured: number;
}

interface Stored extends Totals {
  /** The id these totals are under. */
  readonly device: string;
  /** The totals the server last acknowledged under `device`; null before its first answer. */
  readonly acked: Totals | null;
  /** Every round counted on this device, whichever id: what a player without the server sees. */
  readonly lifetime: PickCounts;
  /** The seeds of the series counted, so none counts twice. */
  readonly counted: readonly number[];
}

export interface BotPicks {
  /**
   * Counts a decided bot series: `rounds` from `you`'s side, favoured as `favouredOf` says (today's
   * marks). Once per `seed`.
   */
  count(
    seed: number,
    rounds: readonly RoundRecord[],
    you: Side,
    favouredOf: (round: RoundRecord) => Side | undefined,
  ): void;
  /** The totals to send, while the server lacks some of them. */
  unsent(): DeviceTally | undefined;
  /** The server's answer to `sent`: kept (`ok`), or this id was folded away (`unknown`). */
  answered(sent: DeviceTally, outcome: 'ok' | 'unknown'): void;
  /** Rounds counted here that the server hasn't acknowledged: added to its total on Profile. */
  unacknowledged(): PickCounts;
  /** Every round counted on this device. */
  lifetime(): PickCounts;
}

const ZERO: Totals = { series: 0, rounds: 0, favoured: 0 };

const whole = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;

function totalsOf(raw: unknown): Totals | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const { series, rounds, favoured } = raw as Record<string, unknown>;
  if (!whole(series) || !whole(rounds) || !whole(favoured) || favoured > rounds) return undefined;
  return { series, rounds, favoured };
}

function decode(raw: unknown): Stored | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const value = raw as Record<string, unknown>;
  const totals = totalsOf(value);
  const lifetime = totalsOf({ series: 0, ...(value['lifetime'] as object) });
  const acked = value['acked'] === null ? null : totalsOf(value['acked']);
  const { device, counted } = value;
  if (totals === undefined || lifetime === undefined || acked === undefined) return undefined;
  if (typeof device !== 'string' || !Array.isArray(counted)) return undefined;
  if (acked !== null && acked.series > totals.series) return undefined;
  return {
    ...totals,
    device,
    acked,
    lifetime: { rounds: lifetime.rounds, favoured: lifetime.favoured },
    counted: counted.filter((seed): seed is number => typeof seed === 'number'),
  };
}

const less = (a: Totals, b: Totals | null): Totals =>
  b === null
    ? a
    : {
        series: a.series - b.series,
        rounds: a.rounds - b.rounds,
        favoured: a.favoured - b.favoured,
      };

export function createBotPicks(
  storage: BotPicksStorage,
  newId: () => string = () => crypto.randomUUID(),
): BotPicks {
  function read(): Stored | undefined {
    try {
      return decode(JSON.parse(storage().getItem(BOT_PICKS_STORAGE_KEY) ?? 'null'));
    } catch {
      return undefined;
    }
  }
  function write(next: Stored): boolean {
    try {
      storage().setItem(BOT_PICKS_STORAGE_KEY, JSON.stringify(next));
      return true;
    } catch {
      return false;
    }
  }
  const fresh = (): Stored => ({
    ...ZERO,
    device: newId(),
    acked: null,
    lifetime: { rounds: 0, favoured: 0 },
    counted: [],
  });

  return {
    count(seed, rounds, you, favouredOf) {
      if (rounds.length === 0) return;
      const stored = read() ?? fresh();
      if (stored.counted.includes(seed)) return;
      const favoured = rounds.filter((round) => favouredOf(round) === you).length;
      write({
        ...stored,
        series: stored.series + 1,
        rounds: stored.rounds + rounds.length,
        favoured: stored.favoured + favoured,
        lifetime: {
          rounds: stored.lifetime.rounds + rounds.length,
          favoured: stored.lifetime.favoured + favoured,
        },
        counted: [...stored.counted, seed].slice(-REMEMBERED_SERIES),
      });
    },
    unsent() {
      const stored = read();
      if (stored === undefined || stored.series === 0) return undefined;
      if (stored.acked !== null && stored.acked.series >= stored.series) return undefined;
      return {
        device: stored.device,
        series: stored.series,
        rounds: stored.rounds,
        favoured: stored.favoured,
        first: stored.acked === null,
      };
    },
    answered(sent, outcome) {
      const stored = read();
      if (stored?.device !== sent.device) return;
      if (outcome === 'ok') {
        if (stored.acked !== null && stored.acked.series >= sent.series) return;
        write({
          ...stored,
          acked: { series: sent.series, rounds: sent.rounds, favoured: sent.favoured },
        });
        return;
      }
      // Folded away on the server (ADR 0102): what it acknowledged is counted there already, so a
      // new id carries only what it never acknowledged.
      write({ ...stored, ...less(stored, stored.acked), device: newId(), acked: null });
    },
    unacknowledged() {
      const stored = read();
      if (stored === undefined) return { rounds: 0, favoured: 0 };
      const { rounds, favoured } = less(stored, stored.acked);
      return { rounds, favoured };
    },
    lifetime: () => read()?.lifetime ?? { rounds: 0, favoured: 0 },
  };
}
