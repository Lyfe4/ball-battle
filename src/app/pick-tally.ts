// "Your picks" over time (ADR 0024 addendum of 2026-11-29): how often this device's player sent a
// ball the counter map favours, counted once per finished round on this device, bot and online
// series alike. Device-local on purpose: bot series never reach the server (ADR 0088), and the
// server can't read the marks of a frozen ruleset (its bundle doesn't export the map), so a server
// tally would count a minority of rounds by rules it doesn't hold. A round is known by its seeds
// (a server's are its own, a local series derives them from its random seed), so a reload, a
// replayed link, Watch again or a resumed series never counts it twice. Storage can be missing or
// throw (private windows); then nothing is counted and Profile says so.
import type { RoundRecord, SeriesState, Side } from '../sim/series.ts';
import { favouredSideOf, marksApply } from '../ui/series/upsets.ts';

export const PICK_TALLY_STORAGE_KEY = 'ballbattle.picks';
/**
 * Rounds remembered as counted, newest last; older keys fall off. Watching a round again that was
 * counted more than this many rounds ago counts it again, which a player would have to go far to do.
 */
export const REMEMBERED_ROUNDS = 400;

export type TallyStorage = () => Pick<Storage, 'getItem' | 'setItem'>;

export interface PickTally {
  /** Rounds counted, and in how many the player's ball was the favoured one. */
  readonly rounds: number;
  readonly favoured: number;
}

interface Stored extends PickTally {
  /** The counted rounds' keys (roundKey). */
  readonly seen: readonly string[];
}

const EMPTY: Stored = { rounds: 0, favoured: 0, seen: [] };

function read(storage: TallyStorage): Stored {
  try {
    const raw: unknown = JSON.parse(storage().getItem(PICK_TALLY_STORAGE_KEY) ?? 'null');
    if (typeof raw !== 'object' || raw === null) return EMPTY;
    const { rounds, favoured, seen } = raw as Record<string, unknown>;
    const whole = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;
    if (!whole(rounds) || !whole(favoured) || favoured > rounds || !Array.isArray(seen)) {
      return EMPTY;
    }
    return { rounds, favoured, seen: seen.filter((key) => typeof key === 'string') };
  } catch {
    return EMPTY;
  }
}

/** One round, wherever it is shown: its balls, its place and the seeds its plays used. */
export function roundKey(record: RoundRecord): string {
  return [record.round, record.a, record.b, ...record.seeds].join(':');
}

/** The tally so far on this device. */
export function pickTally(storage: TallyStorage): PickTally {
  const { rounds, favoured } = read(storage);
  return { rounds, favoured };
}

/**
 * Counts the finished rounds of `state` this device hasn't counted, from `you`'s side. It reads
 * storage on every call and writes only when a round is new (a redrawing screen: roundCounter).
 */
export function countRounds(storage: TallyStorage, state: SeriesState, you: Side): void {
  if (state.rounds.length === 0 || !marksApply(state.setup)) return;
  const stored = read(storage);
  const seen = new Set(stored.seen);
  const fresh = state.rounds.filter((record) => !seen.has(roundKey(record)));
  if (fresh.length === 0) return;
  const favoured = fresh.filter((record) => favouredSideOf(record) === you).length;
  const next: Stored = {
    rounds: stored.rounds + fresh.length,
    favoured: stored.favoured + favoured,
    seen: [...stored.seen, ...fresh.map(roundKey)].slice(-REMEMBERED_ROUNDS),
  };
  try {
    storage().setItem(PICK_TALLY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Not counted this time: the tally is a summary, never a record anything depends on.
  }
}

/**
 * `countRounds` for a screen that redraws every frame: it reads storage only when the newest round
 * (or whose side is counted) changed since the last call.
 */
export function roundCounter(storage: TallyStorage): (state: SeriesState, you: Side) => void {
  let last: string | undefined;
  return (state, you) => {
    const newest = state.rounds.at(-1);
    const key = newest === undefined ? undefined : `${roundKey(newest)}:${you}`;
    if (key === undefined || key === last) return;
    last = key;
    countRounds(storage, state, you);
  };
}
