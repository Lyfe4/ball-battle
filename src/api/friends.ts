// Friends (ADR 0079, PR (c) and (d)): what the page and the API say to each other about an
// account's friends, friend requests, their status and challenges. Accounts only; a friendship is
// named by its own id, never a player's.
import type { BestOf, Format } from '../sim/index.ts';

/**
 * An accepted friend's status (PR (d)): in a live match or lineups with the reader (`with_you`, ADR
 * 0089 addendum of 2026-11-27), else in a live match or waiting in a lobby, else online (a request
 * within ONLINE_MS), else offline. Never shown for a request or a stranger.
 */

// Presence (ADR 0099, 2026-12-02 addendum). An open, visible account page is heard from at least
// every PRESENCE_PING_MS (any request of its own counts; a tiny `POST /me/seen` when there was
// none); the server writes the seen mark at most every SEEN_WRITE_MS; a player not heard from for
// ONLINE_MS is offline. A hidden page sends nothing: it says so once (`/me/away?why=hidden`) and is
// offline HIDDEN_GRACE_MS later unless it shows again; a page closing says so too
// (`/me/away`) and is offline LEAVE_GRACE_MS later unless it reloads. `presence.test.ts` pins how
// these fit: one lost ping never reads as offline, and a page shown again is always written.

/** Online: heard from within this long. Two pings in a row lost (about a minute of silence). */
export const ONLINE_MS = 60_000;
/**
 * A friend coming online pokes every friend heard from within this long (ADR 0103), not only those
 * online: a page with no friend online doesn't ping, and is heard from only by the inbox's 300 s
 * safety read (`INBOX_SAFETY_MS`), plus a read's margin. Any other change pokes only friends online.
 */
export const REACHABLE_MS = 330_000;
/** The server skips writing the seen mark when it was written within this long. */
export const SEEN_WRITE_MS = 20_000;
/** A visible page is heard from at least this often. */
export const PRESENCE_PING_MS = 25_000;
/**
 * A page hidden (another app, another tab, a phone face down) stays online this much longer: a
 * quick switch away and back never shows to friends.
 */
export const HIDDEN_GRACE_MS = 40_000;
/**
 * A page closing on purpose (`POST /me/away`) leaves its player online this much longer: a reload
 * comes back within it and its friends never see offline-then-online (ADR 0099).
 */
export const LEAVE_GRACE_MS = 10_000;

export type FriendStatus = 'online' | 'with_you' | 'in_a_match' | 'offline';

/** A friend, or the other side of a request. */
export interface FriendEntry {
  /** The friendship's id: what accept, remove and challenge name. */
  readonly id: string;
  /** The name everyone sees: the username, else "Player 1234". */
  readonly name: string;
  /** An accepted friend's status; absent for a request. */
  readonly status?: FriendStatus;
  /**
   * In the Friends list only (ADR 0088): the series this account won and lost against this friend,
   * counted as Profile's record counts them; absent when they never finished one together.
   */
  readonly record?: { readonly wins: number; readonly losses: number };
}

/** A challenge a friend sent this account: live, waiting in their lobby (PR (d)); or by turns. */
export interface Invite {
  /** The link's token: Accept opens its lineup. */
  readonly token: string;
  readonly from: string;
  /** The friendship it comes through, for Block and Report name (ADR 0079, 2026-11-25). */
  readonly friend?: string;
  readonly format: Format;
  readonly bestOf: BestOf;
  /** Played live (ADR 0053); else by turns (ADR 0085): Accept builds a lineup first. */
  readonly live: boolean;
  /**
   * Live: how long after this answer the sender's lobby stops unless they're heard from again
   * (`LOBBY_SEEN_MS` after their last read), so the page reads again then and the banner never
   * outlives the lobby (ADR 0089 addendum of 2026-11-27). A duration, not a time: clocks differ.
   */
  readonly stopsInMs?: number;
}

/** A series by turns waiting on this account's pick (ADR 0085): "Your turn". */
export interface TurnWaiting {
  /** The series: `?online=<id>`. */
  readonly seriesId: string;
  /** The other player's name; null when they have been deleted. */
  readonly opponent: string | null;
  /** ISO 8601: the turn runs out then, and the series is forfeit (24 h a turn). */
  readonly deadline: string;
}

/** A series by turns waiting on the other player's pick (ADR 0086): "Sam's turn · 20 h left". */
export interface GameWaiting {
  readonly seriesId: string;
  /** The other player's name; null when they have been deleted. */
  readonly opponent: string | null;
  /** ISO 8601: their turn runs out then. */
  readonly deadline: string;
}

/**
 * How a series by turns ended, as its player sees it: won or lost, played out, or by a turn that ran
 * out (`ranOut`: theirs when won, the player's own when lost).
 */
export type EndingOutcome = 'won' | 'lost' | 'won-ran-out' | 'lost-ran-out';

/** A series by turns that ended and its player hasn't seen yet (ADR 0086): kept until seen. */
export interface Ending {
  readonly seriesId: string;
  readonly opponent: string | null;
  readonly outcome: EndingOutcome;
}

/** GET /api/v1/me/inbox: read every 30 s while the page is visible and the account has friends. */
export interface InboxResponse {
  /** Accepted friends, each with a status. */
  readonly friends: readonly FriendEntry[];
  /** Requests waiting for this account's answer. */
  readonly requests: number;
  readonly invites: readonly Invite[];
  /** Series by turns where it is this account's turn, the soonest deadline first (ADR 0085). */
  readonly turns: readonly TurnWaiting[];
  /**
   * Series by turns waiting on the other player, the soonest deadline first (ADR 0086). Absent from
   * a server from before them: none.
   */
  readonly games?: readonly GameWaiting[];
  /** Series by turns that ended and this account hasn't seen, the latest first (ADR 0086). */
  readonly endings?: readonly Ending[];
}

/** GET /api/v1/friends, and the answer to every change. */
export interface FriendsResponse {
  /** This account's friend code, 8 characters ("7KQ2M9XD"), shown as "7KQ2-M9XD". */
  readonly code: string;
  readonly friends: readonly FriendEntry[];
  /** Requests to this account, waiting for its answer. */
  readonly incoming: readonly FriendEntry[];
  /** Requests this account sent that aren't answered yet (a declined one still reads as sent). */
  readonly outgoing: readonly FriendEntry[];
  /** Players this account blocked, each with Unblock (2026-11-25). */
  readonly blocked: readonly FriendEntry[];
}

/** Why a name is reported: what the owner reads beside it. */
export const REPORT_REASONS = ['offensive', 'impersonation', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** POST /api/v1/friends/:id/report. */
export interface ReportNameRequest {
  readonly reason: ReportReason;
}

export function decodeReportName(body: unknown): ReportNameRequest | undefined {
  if (typeof body !== 'object' || body === null) return undefined;
  const { reason } = body as Record<string, unknown>;
  return REPORT_REASONS.find((known) => known === reason) === undefined
    ? undefined
    : { reason: reason as ReportReason };
}

/** POST /api/v1/friends: a request to a username or a friend code, as typed. */
export interface AddFriendRequest {
  readonly to: string;
}

/** Its answer: sent, or friends at once (they had asked you), with the list as it now is. */
export interface AddFriendResponse extends FriendsResponse {
  readonly outcome: 'requested' | 'friends';
  /** Who it went to, as everyone sees them. */
  readonly name: string;
}

/** Crockford's base32: no I, L, O or U, so a code read aloud or copied by hand can't be misread. */
export const FRIEND_CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const FRIEND_CODE_LENGTH = 8;

/** A stored code: FRIEND_CODE_LENGTH characters of FRIEND_CODE_ALPHABET. */
const FRIEND_CODE = /^[0-9A-HJKMNP-TV-Z]{8}$/;

/** The longest thing worth looking up: a 15-character username, or a code with a dash and spaces. */
const MAX_TO = 20;

/**
 * A friend code as typed ("7kq2-m9xd", "7KQ2 M9XO"), as stored: upper case, without dashes or
 * spaces, the letters Crockford reads as digits (I and L as 1, O as 0) mapped. Undefined when it
 * can't be one.
 */
export function normalFriendCode(text: string): string | undefined {
  const code = text
    .toUpperCase()
    .replace(/[\s-]+/g, '')
    .replace(/[IL]/g, '1')
    .replace(/O/g, '0');
  return FRIEND_CODE.test(code) ? code : undefined;
}

/** "7KQ2M9XD" as shown: "7KQ2-M9XD". */
export function shownFriendCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

/** The body of POST /api/v1/friends, if it is one: trimmed, not empty, not too long. */
export function decodeAddFriend(body: unknown): AddFriendRequest | undefined {
  if (typeof body !== 'object' || body === null) return undefined;
  const { to } = body as Record<string, unknown>;
  if (typeof to !== 'string') return undefined;
  const trimmed = to.trim();
  return trimmed.length === 0 || trimmed.length > MAX_TO ? undefined : { to: trimmed };
}

/** A friendship's id in a path: a UUID. */
export function isFriendshipId(text: string | undefined): text is string {
  return (
    text !== undefined &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(text)
  );
}
