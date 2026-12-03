// /api/v1/me (ADR 0052, section 2).
// - GET: the player as they see themselves, setting the page's player hint (cookie.ts).
// - DELETE: "Forget me", also with vs Friend switched off (ADR 0078). Deletes the player at once: their auth user and profile, their open
//   challenges, and their open series (forfeited to the opponent). Finished series stay in the
//   opponent's history with this player shown as "Deleted player". The cookie is cleared; the
//   client clears every `ballbattle.*` key.
// - PUT /api/v1/me/username {username}: an account chooses its username (ADR 0079, username.ts),
//   only while accounts are on.
// - GET /api/v1/me/inbox: an account's friends' status, requests and challenges (ADR 0079 PR (d)).
// - POST /api/v1/me/progress {generation, facts, reset?, tally?}: what the player has seen, and a
//   device's "Your picks" against the bot (ADR 0102), guest or account. Served by this function so
//   a write never meets a cold start of its own (`/me` is read on every visit).
// - GET /api/v1/me/match: the live match or lobby to go back to, or null (ADR 0053). Never a
//   heartbeat: a player on home is away from their match.
import { decodeProgressWrite, type Progress, type ProgressResponse } from '../../api/progress.ts';
import type { PlayerResponse } from '../../api/session.ts';
import { deleteUser } from '../auth-admin.ts';
import type { Config } from '../config.ts';
import { meOf, type Profile } from '../db/profiles.ts';
import { clearedSessionCookie, playerHintCookie } from '../cookie.ts';
import type { CurrentMatchResponse } from '../../api/live.ts';
import { currentMatch } from '../current-match.ts';
import { writeProgress } from '../db/progress.ts';
import { guard, jsonBody } from '../guard.ts';
import { alsoWhileOff, ApiError, json, type RouteHandler } from '../http.ts';
import { inboxOf } from '../inbox.ts';
import { LIMITS, refuseOver } from '../rate-limit.ts';
import { spendRead } from '../read-count.ts';
import { sessionOf, sessionWith } from '../session.ts';
import { requireAccounts } from '../sign-in.ts';
import { chooseUsername } from '../username.ts';

/** The player as they see themselves; an account says so only where accounts are on (ADR 0079). */
export function playerResponse(
  config: Config,
  player: Profile,
  played?: boolean,
  progress?: Progress,
): PlayerResponse {
  const seen = progress === undefined ? {} : { progress };
  if (!config.accounts) return { name: player.name, ...seen };
  return {
    name: player.name,
    account: player.account,
    username: player.username,
    ...(player.account && played !== undefined ? { played } : {}),
    ...seen,
  };
}

export const me: RouteHandler = alsoWhileOff(
  async (request, context) => {
    guard(request, ['GET', 'DELETE']);
    if (request.method === 'GET') {
      // The profile, whether the account has played online and its progress (ADR 0102), in one
      // round trip (sessionWith).
      const { session, read } = await sessionWith(request, context, (reader) =>
        meOf(context.deps.sql, reader.userId, reader.sessionId),
      );
      // A device signed in before the hint existed gets it on its first read (cookie.ts).
      context.setCookie(playerHintCookie());
      return json(200, playerResponse(context.deps.config, session, read.played, read.progress));
    }
    const player = await sessionOf(request, context);
    await deleteUser(context.deps.config, player.userId);
    context.setCookie(clearedSessionCookie());
    return json(204, null);
  },
  // Forget me works whether or not vs Friend is switched on (ADR 0078).
  (request) => request.method === 'DELETE',
);

export const meMatch: RouteHandler = async (request, context) => {
  guard(request, ['GET']);
  const player = await sessionOf(request, context);
  await spendRead(context.deps, player.userId);
  const match = await currentMatch(context.deps, player.userId);
  const body: CurrentMatchResponse = { match };
  return json(200, body, { 'Cache-Control': 'private, no-store' });
};

/**
 * GET /api/v1/me/inbox (ADR 0079, PR (d)): friends' status, requests waiting and friends'
 * challenges, read every 30 s while an account's page is visible. Counted as a read.
 */
export const meInbox: RouteHandler = async (request, context) => {
  requireAccounts(context);
  guard(request, ['GET']);
  const player = await sessionOf(request, context);
  if (!player.account) throw new ApiError(403, 'not_an_account', 'Sign in to see your friends');
  await spendRead(context.deps, player.userId);
  return json(200, await inboxOf(context.deps, player.userId), {
    'Cache-Control': 'private, no-store',
  });
};

export const meUsername: RouteHandler = async (request, context) => {
  requireAccounts(context);
  guard(request, ['PUT']);
  return json(200, await chooseUsername(request, context));
};

/** The largest progress write: a first sign-in's merge of every fact a device holds. */
export const MAX_PROGRESS_BYTES = 65_536;

/**
 * POST /api/v1/me/progress (ADR 0102): one statement (`writeProgress`), counted per player. Never
 * marks the player seen: a write may come from a page closing, which is not a sign of life.
 */
export const meProgress: RouteHandler = async (request, context) => {
  guard(request, ['POST']);
  const write = decodeProgressWrite(await jsonBody(request, MAX_PROGRESS_BYTES));
  if (write === undefined) throw new ApiError(400, 'bad_request', 'Send progress as facts');
  const { read } = await sessionWith(request, context, (reader) =>
    writeProgress(context.deps.sql, reader, write, { limit: LIMITS.progress, weight: 1 }),
  );
  if (read.spent !== undefined) refuseOver(LIMITS.progress, read.spent);
  const body: ProgressResponse = {
    generation: read.generation,
    facts: read.facts,
    ...(read.tallyKnown === undefined ? {} : { tally: read.tallyKnown ? 'ok' : 'unknown' }),
  };
  return json(200, body);
};

/** The `/me` function's routes: the player, and their progress writes. */
export const meRoutes: RouteHandler = alsoWhileOff(
  (request, context) =>
    new URL(request.url).pathname.endsWith('/progress')
      ? meProgress(request, context)
      : me(request, context),
  // Forget me works whether or not vs Friend is switched on (ADR 0078); nothing else does.
  (request) => request.method === 'DELETE' && !new URL(request.url).pathname.endsWith('/progress'),
);
