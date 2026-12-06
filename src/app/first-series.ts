// The guided first series (ADR 0090): a brand-new device's first series is Best of 3 · Reveal
// against the Easy bot, with home and the lineup showing less until it is over. Remembered on the
// device beside the tips (tips.ts), in its style: storage can be missing or throw, and then the
// device counts as done, so nobody is ever held in the guided state.
//
// With no key of its own, a device is new unless it has played before (a key only real play
// writes, PLAYED_KEYS), so an existing player never sees it (D6). Reading writes nothing: a first
// page load (or the reload after Log out, which leaves nothing of the player) stays empty. The
// guided state is written when the first series starts (`begin`), before any key it writes itself
// (its saved series, its tips) could end it early. Three states: 'guided' (the first series is ahead),
// 'graduated' (it was played here and is over: the new ways to play wear "New" until tried) and
// 'done' (skipped, or a device that played before: everything, nothing marked new).
//
// A fourth, 'pending' (ADR 0102): a device with no key of its own but the player hint (Safari wiped
// its storage, or a second browser of a player online) waits for `/me`, whose facts say where the
// player is. Home's Play waits with it; `settle` ends it, the facts learnt or not.
import type { Format } from '../sim/series.ts';
import { valuesOf, type FactHolder } from './progress-facts.ts';

export const FIRST_SERIES_STORAGE_KEY = 'ballbattle.firstSeries';
/** The formats a graduated device has chosen in What to play: their "New" tag is gone. */
export const FORMATS_CHOSEN_STORAGE_KEY = 'ballbattle.formatsChosen';
/** The formats whose one-time "How it goes" box has shown at the start of a series. */
export const FORMATS_TAUGHT_STORAGE_KEY = 'ballbattle.formatsTaught';

/**
 * Keys only a player's own play writes: a format or an opponent chosen, an ability hint or a what
 * to watch card seen (in a fight, never the home demo), a series saved, ADR 0036's old count of
 * cards seen. Never a key a first page load writes (sound, speed, the stage's first paint, the
 * slow-frames line) or a remembered setting alone. Named here, not imported: this module loads
 * before anything else decides the build (modes.ts reads it); first-series.test.ts pins each name
 * to its owner's constant.
 */
export const PLAYED_KEYS: readonly string[] = [
  'ballbattle.playFormat',
  'ballbattle.playOpponent',
  'ballbattle.hintsSeen',
  'ballbattle.readySeen',
  'ballbattle.series',
  'ballbattle.versusSeen',
];

/**
 * A way to play What to play can tag "New": a format, or the draft (ADR 0095), a way of picking.
 */
export type Way = Format | 'draft';

/** The ways taught by a box and tagged "New": Reveal is taught by the first series itself. */
const LATER_WAYS: readonly Way[] = ['showdown', 'blind', 'draft'];
/** Every way a `chose:` or `coach:` fact may name. */
const WAYS: readonly string[] = ['reveal', ...LATER_WAYS];

type State = 'pending' | 'guided' | 'graduated' | 'done';

/** The ladder (ADR 0102): a device takes the highest state it knows, and done beats graduated. */
const RANK: Readonly<Record<State, number>> = { pending: 0, guided: 0, graduated: 1, done: 2 };

export type FirstSeriesStorage = () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface FirstSeries extends FactHolder {
  /**
   * False while the guided first series is ahead (or under way); true for everyone else, and while
   * pending (a player the server is asked about has most likely played).
   */
  done(): boolean;
  /** Waiting for `/me` to say what the player has seen (ADR 0102): home's Play waits too. */
  pending(): boolean;
  /** `/me` answered (its facts already learnt) or can't be asked: decided on the device now. */
  settle(): void;
  /** The guided first series starts (Play): remembered, so the keys it writes can't end it. */
  begin(): void;
  /** The first series is over, finished or left: everything shows, the new formats marked new. */
  finish(): void;
  /** Skip: show me everything. Everything shows, nothing marked new. */
  skip(): void;
  /** "Show all tips again": the next visit is a first one again. */
  reset(): void;
  /** What to play tags `way` "New": graduated here, and not chosen since. */
  isNew(way: Way): boolean;
  /** `way` was chosen in What to play (or a draft played): no longer new. */
  chose(way: Way): void;
  /** True the first time a graduated device starts a series in `format`: its "How it goes" box. */
  takeFormatBox(format: Format): boolean;
  /**
   * True the first time any device past its first series drafts (ADR 0095): the draft's coach.
   * The draft is new to every player, not only to a device that just graduated. `live`: a friend's
   * live draft, which teaches even before the guided first series (a challenge can come first).
   */
  takeDraftBox(live?: boolean): boolean;
  /** Calls `listener` whenever the state changes on this page (home redraws Play, ADR 0090). */
  listen(listener: () => void): void;
}

function read(storage: FirstSeriesStorage, key: string): string | null {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}

function write(storage: FirstSeriesStorage, key: string, value: string | undefined): void {
  try {
    if (value === undefined) storage().removeItem(key);
    else storage().setItem(key, value);
  } catch {
    // Not remembered: this page load keeps its answer in memory.
  }
}

const setOf = (value: string | null) => new Set((value ?? '').split(',').filter((x) => x !== ''));

/**
 * The device's state, decided on its first read (nothing written). Storage that throws is done; a
 * new device that may have a player online (`mayWait`) is pending until `/me` says.
 */
function decide(storage: FirstSeriesStorage, mayWait: () => boolean): State {
  try {
    const stored = storage().getItem(FIRST_SERIES_STORAGE_KEY);
    if (stored === 'guided' || stored === 'graduated' || stored === 'done') return stored;
    if (PLAYED_KEYS.some((key) => storage().getItem(key) !== null)) return 'done';
    return mayWait() ? 'pending' : 'guided';
  } catch {
    return 'done';
  }
}

/**
 * The device's first-series state, read on first use, not when made: the page asks when home first
 * shows. `mayWait`: the device may have a player online, whose `/me` the page asks (the hint cookie).
 */
export function createFirstSeries(
  storage: FirstSeriesStorage,
  mayWait: () => boolean = () => false,
): FirstSeries {
  // Kept in memory too, so a page load stays consistent when a write fails.
  let known: State | undefined;
  /** Settled before the first read: nothing to wait for. */
  let noWait = false;
  const state = (): State => (known ??= decide(storage, () => !noWait && mayWait()));
  const chosen = setOf(read(storage, FORMATS_CHOSEN_STORAGE_KEY));
  const taught = setOf(read(storage, FORMATS_TAUGHT_STORAGE_KEY));
  const later = (way: Way) => state() === 'graduated' && LATER_WAYS.includes(way);
  const listeners: (() => void)[] = [];
  const become = (next: State) => {
    const changed = known !== next;
    known = next;
    write(storage, FIRST_SERIES_STORAGE_KEY, next);
    if (changed) for (const listener of listeners) listener();
  };
  /** A first visit again: guided, and nothing chosen or taught. */
  const reset = () => {
    become('guided');
    chosen.clear();
    taught.clear();
    write(storage, FORMATS_CHOSEN_STORAGE_KEY, undefined);
    write(storage, FORMATS_TAUGHT_STORAGE_KEY, undefined);
  };
  return {
    done: () => state() !== 'guided',
    pending: () => state() === 'pending',
    settle() {
      noWait = true;
      if (known !== 'pending') return;
      // Decided as a device with no player: nothing written until the first series begins.
      known = decide(storage, () => false);
      for (const listener of listeners) listener();
    },
    begin() {
      if (state() === 'guided') become('guided');
    },
    finish() {
      if (state() === 'guided') become('graduated');
    },
    skip() {
      if (state() === 'guided' || state() === 'pending') become('done');
    },
    forget: reset,
    reset,
    isNew: (way) => later(way) && !chosen.has(way),
    chose(way) {
      if (!later(way) || chosen.has(way)) return;
      chosen.add(way);
      write(storage, FORMATS_CHOSEN_STORAGE_KEY, [...chosen].join(','));
    },
    listen(listener) {
      listeners.push(listener);
    },
    takeFormatBox(format) {
      if (!later(format) || taught.has(format)) return false;
      taught.add(format);
      write(storage, FORMATS_TAUGHT_STORAGE_KEY, [...taught].join(','));
      return true;
    },
    facts() {
      const now = state();
      return [
        ...(now === 'graduated' || now === 'done' ? [`first:${now}`] : []),
        ...[...chosen].map((way) => `chose:${way}`),
        ...[...taught].map((way) => `coach:${way}`),
      ];
    },
    absorb(facts) {
      const ways = (kind: string) => valuesOf(facts, kind).filter((way) => WAYS.includes(way));
      const chosenBefore = chosen.size;
      for (const way of ways('chose')) chosen.add(way);
      if (chosen.size !== chosenBefore) {
        write(storage, FORMATS_CHOSEN_STORAGE_KEY, [...chosen].join(','));
      }
      const taughtBefore = taught.size;
      for (const way of ways('coach')) taught.add(way);
      if (taught.size !== taughtBefore) {
        write(storage, FORMATS_TAUGHT_STORAGE_KEY, [...taught].join(','));
      }
      // The highest rung learnt, last, so a listener (home) redraws with the ways already learnt.
      const rungs = valuesOf(facts, 'first');
      const first = rungs.includes('done')
        ? 'done'
        : rungs.includes('graduated')
          ? 'graduated'
          : undefined;
      if (first !== undefined && RANK[first] > RANK[state()]) become(first);
    },
    takeDraftBox(live = false) {
      if ((!live && state() === 'guided') || taught.has('draft')) return false;
      taught.add('draft');
      write(storage, FORMATS_TAUGHT_STORAGE_KEY, [...taught].join(','));
      return true;
    },
  };
}
