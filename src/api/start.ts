// Lineups picked together (ADR 0080), shared by the server and the page. Once a live challenge is
// accepted, or both players say yes to a rematch, both build their lineups at once against one
// clock, each in secret: a start. Each phone sees whether the other is still choosing or ready,
// never their balls. When both are locked in, or the clock runs out, the server makes the series
// (and only then its seeds, ADR 0051): a lineup still being built is finished at random, and a
// player who never opened the lineup loses by `start_missed`. Every time is the database's.
import type { BestOf, Format, Side } from '../sim/index.ts';
import { lineupOf } from './challenges.ts';

/** From the agreement, both lineups must be in within this long. */
export function startLineupMs(bestOf: BestOf): number {
  return bestOf === 5 ? 75_000 : 60_000;
}

/**
 * The live draft (ADR 0095 phase 2): each pick has this long, the second of two in a row too (its
 * clock starts from the first, ADR 0095 addendum of 2026-11-30). 12 s was too short on staging: a
 * player missed picks, above all the second of a double, while reading the hints. Twelve picks
 * (Best of 5) at most 4 min; the offline draft's picks take 3 to 8 s, so a pick the other waits on
 * rarely runs long.
 */
export const DRAFT_PICK_MS = 20_000;
/**
 * The first pick has this long more: the other phone learns of the start, and the coin toss for who
 * picks first plays on both (2026-11-30): the live series' own toss lead (`TOSS_LEAD_MS`, ADR 0061),
 * "Get ready" 3 s, the flip 2 s, the result 1.5 s, so a phone that arrives a few seconds late still
 * sees the coin.
 */
export const DRAFT_LEAD_MS = 6_500;
/**
 * From the agreement, both players must open the draft within this long: whoever hasn't loses by
 * `start_missed` (the clock finishes the draft at random so the series exists, ADR 0080).
 */
export const DRAFT_ARRIVE_MS = 30_000;

/** A drafted start as a player sees it: every pick is public, in the order made. */
export interface DraftedView {
  /** Balls each side drafts (4, 6 or 8). */
  readonly size: number;
  /** Who drafts first (the toss); the other side shows first in round 1. */
  readonly first: Side;
  /** Every ball taken, in the order picked (the snake order from `first` says whose). */
  readonly picks: readonly string[];
  /** The indexes of `picks` the clock took at random when their time ran out. */
  readonly auto: readonly number[];
  /** When the pick due runs out, ms since the epoch; null once the draft is done. */
  readonly pickBy: number | null;
}

/** GET /api/v1/starts/:id, and every answer of POST to it. */
export interface StartView {
  readonly id: string;
  readonly you: Side;
  readonly format: Format;
  readonly bestOf: BestOf;
  /** The other player's name; null when they have been deleted. */
  readonly they: string | null;
  /** When the lineups are due, ms since the epoch. */
  readonly deadline: number;
  /** The database's clock at the read. */
  readonly now: number;
  /** The viewer's own lineup as the server holds it: the draft so far, or the locked lineup. */
  readonly draft: readonly string[];
  /** The draft sequence the server holds, so a reload carries on counting from it. */
  readonly seq: number;
  /** The viewer's lineup is locked in. */
  readonly locked: boolean;
  /** The other player's lineup is locked in (never which balls). */
  readonly theirsLocked: boolean;
  /** The series, once made. */
  readonly seriesId: string | null;
  /** Sides whose lineup the clock finished at random, once made. */
  readonly filled: readonly Side[];
  /** Sides that never opened the lineup and lost by `start_missed`, once made. */
  readonly missed: readonly Side[];
  /** The ended live series this start is a rematch of, if it is one. */
  readonly rematchOf: string | null;
  /** The draft (ADR 0095), when this start drafts; null when both pick at once (ADR 0080). */
  readonly drafted: DraftedView | null;
}

/**
 * POST /api/v1/starts/:id on a drafted start: take `pick` as the draft's pick number `index`
 * (0-based, the picks so far), so a retry, a double tap or a stale tab's pick changes nothing.
 */
export interface StartPick {
  readonly pick: string;
  readonly index: number;
}

/**
 * POST /api/v1/starts/:id `{leave: true}` on a drafted start: the player leaves the draft and loses
 * the match by forfeit (`left`); the clock finishes the draft at random so the series exists.
 */
export interface StartLeave {
  readonly leave: true;
}

export const decodeStartLeave = (body: unknown): StartLeave | undefined =>
  typeof body === 'object' && body !== null && (body as Record<string, unknown>)['leave'] === true
    ? { leave: true }
    : undefined;

/** The most picks a draft takes (8 a side). */
const MOST_PICKS = 16;

export function decodeStartPick(body: unknown): StartPick | undefined {
  if (typeof body !== 'object' || body === null) return undefined;
  const { pick, index } = body as Record<string, unknown>;
  if (typeof pick !== 'string' || pick.length === 0 || pick.length > 40) return undefined;
  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= MOST_PICKS) {
    return undefined;
  }
  return { pick, index };
}

/**
 * POST /api/v1/starts/:id: the lineup so far (`lock` false, any length up to `bestOf`, sent on
 * every change with a rising `seq`), or the whole lineup locked in (`lock` true). A draft older than
 * the one held changes nothing; nothing changes once locked.
 */
export interface StartMove {
  readonly lineup: readonly string[];
  readonly lock: boolean;
  readonly seq: number;
}

/** The largest draft counter the database holds (a Postgres `integer`). */
export const MAX_SEQ = 0x7fff_ffff;

export function decodeStartMove(body: unknown): StartMove | undefined {
  if (typeof body !== 'object' || body === null) return undefined;
  const fields = body as Record<string, unknown>;
  const lineup = lineupOf(fields['lineup']);
  const { lock, seq } = fields;
  if (lineup === undefined || typeof lock !== 'boolean') return undefined;
  // The draft's counter is a Postgres integer: anything larger is refused here, never a 500 there.
  if (typeof seq !== 'number' || !Number.isSafeInteger(seq) || seq < 0 || seq > MAX_SEQ) {
    return undefined;
  }
  return { lineup, lock, seq };
}

const sideOf = (value: unknown): Side | undefined =>
  value === 'a' || value === 'b' ? value : undefined;
const sidesOf = (value: unknown): Side[] | undefined =>
  Array.isArray(value) && value.every((one) => sideOf(one) !== undefined)
    ? (value as Side[])
    : undefined;
const stringOrNull = (value: unknown): value is string | null =>
  value === null || typeof value === 'string';

/** A drafted start's draft from the server; null for none, undefined for anything else. */
function draftedOf(value: unknown): DraftedView | null | undefined {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'object') return undefined;
  const raw = value as Record<string, unknown>;
  const first = sideOf(raw['first']);
  const picks = raw['picks'];
  const auto = raw['auto'];
  const { size, pickBy } = raw;
  const valid =
    (size === 4 || size === 6 || size === 8) &&
    first !== undefined &&
    Array.isArray(picks) &&
    picks.length <= 2 * size &&
    picks.every((ball) => typeof ball === 'string') &&
    Array.isArray(auto) &&
    auto.every((index) => Number.isInteger(index)) &&
    (pickBy === null || typeof pickBy === 'number');
  return valid ? { size, first, picks, auto: auto as number[], pickBy } : undefined;
}

/** A start's view from the server; undefined for anything else. Never throws. */
export function decodeStartView(body: unknown): StartView | undefined {
  if (typeof body !== 'object' || body === null) return undefined;
  const raw = body as Record<string, unknown>;
  const you = sideOf(raw['you']);
  const format = raw['format'] === 'reveal' || raw['format'] === 'showdown' ? raw['format'] : null;
  const bestOf = raw['bestOf'] === 3 || raw['bestOf'] === 5 ? raw['bestOf'] : null;
  const draft = lineupOf(raw['draft']);
  const filled = sidesOf(raw['filled']);
  const missed = sidesOf(raw['missed']);
  const drafted = draftedOf(raw['drafted']);
  const { id, they, deadline, now, seq, locked, theirsLocked, seriesId, rematchOf } = raw;
  if (
    typeof id !== 'string' ||
    you === undefined ||
    format === null ||
    bestOf === null ||
    draft === undefined ||
    filled === undefined ||
    missed === undefined ||
    drafted === undefined ||
    !stringOrNull(they) ||
    typeof deadline !== 'number' ||
    typeof now !== 'number' ||
    typeof seq !== 'number' ||
    typeof locked !== 'boolean' ||
    typeof theirsLocked !== 'boolean' ||
    !stringOrNull(seriesId) ||
    !stringOrNull(rematchOf)
  ) {
    return undefined;
  }
  return {
    id,
    you,
    format,
    bestOf,
    they,
    deadline,
    now,
    draft,
    seq,
    locked,
    theirsLocked,
    seriesId,
    filled,
    missed,
    rematchOf,
    drafted,
  };
}
