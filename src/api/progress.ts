// The player's progress on their profile (ADR 0102): what they have seen, as facts
// (src/app/progress-facts.ts), and "Your picks" against the bot, as each device's running totals.
// `POST /api/v1/me/progress` sends what the server lacks; `/me` reads it back.

/** The facts the player's profile holds, under the generation they belong to. */
export interface Progress {
  /** Bumped by "Show all tips again": facts sent under an older one are never written. */
  readonly generation: number;
  /** Sorted, no repeats. */
  readonly facts: readonly string[];
}

/** A device's own "Your picks" against the bot, its totals since it made `device`. */
export interface DeviceTally {
  /** A random id the device made for itself (a v4 UUID). */
  readonly device: string;
  /** Bot series it has counted, its rounds and the rounds its ball was favoured in. All only grow. */
  readonly series: number;
  readonly rounds: number;
  readonly favoured: number;
  /**
   * No answer has acknowledged this device yet. A device that was acknowledged and is then unknown
   * was folded away (ADR 0102): the server refuses it, rather than count its totals twice.
   */
  readonly first: boolean;
}

/** POST /api/v1/me/progress. */
export interface ProgressWrite {
  /** The generation the device last learnt. */
  readonly generation: number;
  /** Facts the device holds that the server may lack. */
  readonly facts: readonly string[];
  /** "Show all tips again": empty the facts and start the next generation. */
  readonly reset?: true;
  readonly tally?: DeviceTally;
}

/** The answer: the profile's whole set after the write, and what became of the tally. */
export interface ProgressResponse extends Progress {
  /** `unknown`: the device was folded away; it starts a new id with what it never sent. */
  readonly tally?: 'ok' | 'unknown';
}

/**
 * The shape of a fact: never a ball id checked against a roster, which the server doesn't import
 * (ADR 0052). Kept in step with `partsOf` (progress-facts.ts), whose test reads every fact through
 * both.
 */
export const FACT =
  /^(first:(graduated|done)|hint:[A-Za-z0-9-]{1,32}|ready:[a-z0-9-]{1,32}\|[a-z0-9-]{1,32}|(chose|coach):(reveal|showdown|blind|draft)|line:favoured)$/;

/**
 * At most this many facts in one write: 35 balls make 595 pairings and 36 hints, and the longest
 * fact is 71 characters, so a full write stays under the route's 64 KiB (a page sends more in
 * several).
 */
export const MOST_FACTS_SENT = 850;
/** At most this many on a profile (the column's check). */
export const MOST_FACTS_KEPT = 4096;
/** A tally's totals stay under this (a device can't count more bot series in a lifetime). */
const MOST_COUNTED = 1_000_000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const count = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) < MOST_COUNTED;

function decodeTally(raw: unknown): DeviceTally | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const { device, series, rounds, favoured, first } = raw as Record<string, unknown>;
  if (typeof device !== 'string' || !UUID.test(device)) return undefined;
  if (!count(series) || series === 0 || !count(rounds) || !count(favoured)) return undefined;
  if (favoured > rounds || typeof first !== 'boolean') return undefined;
  return { device, series, rounds, favoured, first };
}

/** The body of a progress write, if it is one. Takes anything; never throws. */
export function decodeProgressWrite(raw: unknown): ProgressWrite | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const { generation, facts, reset, tally } = raw as Record<string, unknown>;
  if (!Number.isInteger(generation) || (generation as number) < 0) return undefined;
  if ((generation as number) > 2 ** 31 - 2) return undefined;
  if (!Array.isArray(facts) || facts.length > MOST_FACTS_SENT) return undefined;
  if (!facts.every((fact): fact is string => typeof fact === 'string' && FACT.test(fact))) {
    return undefined;
  }
  if (reset !== undefined && reset !== true) return undefined;
  if (reset === true && facts.length > 0) return undefined;
  const decodedTally = tally === undefined ? undefined : decodeTally(tally);
  if (tally !== undefined && decodedTally === undefined) return undefined;
  return {
    generation: generation as number,
    facts: [...new Set(facts)].sort(),
    ...(reset === true ? { reset } : {}),
    ...(decodedTally === undefined ? {} : { tally: decodedTally }),
  };
}
