// What a newcomer has already been shown (ADR 0036, 0037), remembered on their device: the balls
// whose ability hint has shown, the pairings whose "what to watch" card has shown, and the two
// switches the settings menu shows (ADR 0040): ability hints, and what-to-watch cards. Storage can
// be missing or throw (private windows, blocked site data); then tips still work for this page load
// and are simply shown again next time. What has been seen is also a set of facts (ADR 0102,
// progress-facts.ts) that follows the player; the switches stay this device's own (ADR 0040).
import { valuesOf, type FactHolder } from './progress-facts.ts';

/** 'off' while ability hints are off. Before ADR 0040 it turned the cards off too. */
export const TIPS_STORAGE_KEY = 'ballbattle.tips';
export const HINTS_SEEN_STORAGE_KEY = 'ballbattle.hintsSeen';
export const READY_SEEN_STORAGE_KEY = 'ballbattle.readySeen';
/** 'on' or 'off'; missing on a device from before ADR 0040, where the cards follow the old switch. */
export const READY_CARD_STORAGE_KEY = 'ballbattle.readyCard';
/** 'seen' once the slow-frames line has shown (frame-tip.ts, ADR 0063 addendum). */
export const FRAME_TIP_STORAGE_KEY = 'ballbattle.frameTipSeen';
/**
 * Where a favoured ball's loss said favoured is never certain (feedback 1, 8A): the series and
 * round it was said under, so a reload shows it there again and nowhere else.
 */
export const FAVOURED_LOSS_STORAGE_KEY = 'ballbattle.favouredLossSeen';
/** Where the favoured-loss line was said when another device said it: no round of this one. */
export const FAVOURED_LOSS_ELSEWHERE = 'elsewhere';
/** ADR 0036's count of versus cards seen; cleared by a reset, never read. */
const OLD_VERSUS_STORAGE_KEY = 'ballbattle.versusSeen';

export type TipStorage = () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface Tips extends FactHolder {
  /** Ability hints in the arena ("Lightning!"). */
  enabled(): boolean;
  setEnabled(on: boolean): void;
  /** The ready moment's "what to watch" card (its Hide tips turns it off). */
  readyCards(): boolean;
  setReadyCards(on: boolean): void;
  /** True the first time this device sees `key` (a ball's ability) while hints are on. */
  takeHint(key: string): boolean;
  /**
   * A hint taken but never shown (nothing of its ball was left on the court by its turn, or the
   * fight ended first): unseen again, so it shows in a later fight.
   */
  giveBackHint(key: string): void;
  /**
   * True the first time this device meets the pairing of `a` and `b` (either order), while the
   * cards are on; marks it seen. The card's reason is per pairing, so it shows exactly when it
   * says something new.
   */
  takeReady(a: string, b: string): boolean;
  /**
   * True the first time this device is told why fights look less smooth (slow frames); marks it
   * seen. Not a teaching tip, so the hints switch leaves it alone.
   */
  takeFrameTip(): boolean;
  /**
   * True the first time this device sees its favoured ball (▲ or ▲▲) lose a round, `where` naming
   * it (its series and round), and again for that same round (a reload puts it back as it was);
   * false for any other. Once ever, whatever the hints switch says: a line on the result, not a tip.
   */
  takeFavouredLoss(where: string): boolean;
  /** "Show all tips again": both switches on, and every hint, card and line unseen. */
  reset(): void;
}

function read(storage: TipStorage, key: string): string | null {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}

function write(storage: TipStorage, key: string, value: string | undefined): void {
  try {
    if (value === undefined) storage().removeItem(key);
    else storage().setItem(key, value);
  } catch {
    // Not remembered this time: the tip is simply shown again on the next visit.
  }
}

const listOf = (value: string | null) => (value ?? '').split(',').filter((id) => id !== '');

/** One key for a pairing, whichever slot each ball is in. */
export const pairKey = (a: string, b: string) => [a, b].sort().join('|');

export function createTips(storage: TipStorage): Tips {
  // Kept in memory too, so a tip never repeats within a page load even when storage fails.
  let on = read(storage, TIPS_STORAGE_KEY) !== 'off';
  const storedCards = read(storage, READY_CARD_STORAGE_KEY);
  // A device that turned all tips off before the split keeps its cards off too.
  let cards = storedCards === null ? on : storedCards !== 'off';
  if (storedCards === null && !cards) write(storage, READY_CARD_STORAGE_KEY, 'off');
  const seen = new Set(listOf(read(storage, HINTS_SEEN_STORAGE_KEY)));
  const pairs = new Set(listOf(read(storage, READY_SEEN_STORAGE_KEY)));
  let frameTipSeen = read(storage, FRAME_TIP_STORAGE_KEY) !== null;
  let favouredLossAt = read(storage, FAVOURED_LOSS_STORAGE_KEY);
  return {
    enabled: () => on,
    setEnabled(next) {
      on = next;
      write(storage, TIPS_STORAGE_KEY, next ? undefined : 'off');
    },
    readyCards: () => cards,
    setReadyCards(next) {
      cards = next;
      write(storage, READY_CARD_STORAGE_KEY, next ? 'on' : 'off');
    },
    takeHint(key) {
      if (!on || seen.has(key)) return false;
      seen.add(key);
      write(storage, HINTS_SEEN_STORAGE_KEY, [...seen].join(','));
      return true;
    },
    giveBackHint(key) {
      if (!seen.delete(key)) return;
      write(storage, HINTS_SEEN_STORAGE_KEY, seen.size === 0 ? undefined : [...seen].join(','));
    },
    takeReady(a, b) {
      const key = pairKey(a, b);
      if (!cards || pairs.has(key)) return false;
      pairs.add(key);
      write(storage, READY_SEEN_STORAGE_KEY, [...pairs].join(','));
      return true;
    },
    takeFrameTip() {
      if (frameTipSeen) return false;
      frameTipSeen = true;
      write(storage, FRAME_TIP_STORAGE_KEY, 'seen');
      return true;
    },
    takeFavouredLoss(where) {
      if (favouredLossAt !== null) return favouredLossAt === where;
      favouredLossAt = where;
      write(storage, FAVOURED_LOSS_STORAGE_KEY, where);
      return true;
    },
    facts: () => [
      ...[...seen].map((id) => `hint:${id}`),
      ...[...pairs].map((pair) => `ready:${pair}`),
      ...(favouredLossAt === null ? [] : ['line:favoured']),
    ],
    absorb(facts) {
      const hintsBefore = seen.size;
      for (const id of valuesOf(facts, 'hint')) seen.add(id);
      if (seen.size !== hintsBefore) write(storage, HINTS_SEEN_STORAGE_KEY, [...seen].join(','));
      const pairsBefore = pairs.size;
      for (const pair of valuesOf(facts, 'ready')) pairs.add(pair);
      if (pairs.size !== pairsBefore) write(storage, READY_SEEN_STORAGE_KEY, [...pairs].join(','));
      // Said on another device: under no round of this one, so it is never said here.
      if (facts.includes('line:favoured') && favouredLossAt === null) {
        favouredLossAt = FAVOURED_LOSS_ELSEWHERE;
        write(storage, FAVOURED_LOSS_STORAGE_KEY, FAVOURED_LOSS_ELSEWHERE);
      }
    },
    forget() {
      favouredLossAt = null;
      seen.clear();
      pairs.clear();
      for (const key of [
        HINTS_SEEN_STORAGE_KEY,
        READY_SEEN_STORAGE_KEY,
        FAVOURED_LOSS_STORAGE_KEY,
        OLD_VERSUS_STORAGE_KEY,
      ]) {
        write(storage, key, undefined);
      }
    },
    reset() {
      frameTipSeen = false;
      favouredLossAt = null;
      seen.clear();
      pairs.clear();
      on = true;
      cards = true;
      for (const key of [
        HINTS_SEEN_STORAGE_KEY,
        READY_SEEN_STORAGE_KEY,
        READY_CARD_STORAGE_KEY,
        TIPS_STORAGE_KEY,
        FRAME_TIP_STORAGE_KEY,
        FAVOURED_LOSS_STORAGE_KEY,
        OLD_VERSUS_STORAGE_KEY,
      ]) {
        write(storage, key, undefined);
      }
    },
  };
}
