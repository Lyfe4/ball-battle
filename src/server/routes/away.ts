// An account page's presence (ADR 0099 and its addendum of 2026-12-02). Neither is a read: each
// writes at most one row, answers nothing and is never counted.
//
// POST /api/v1/me/away: the page is closing (pagehide), so its friends see it go offline in
// seconds, not after the whole online window; `?why=hidden`: the page was hidden (another app,
// another tab), offline after a longer grace unless it shows again. Sent with `keepalive` and no
// body, so nobody reads the answer.
//
// POST /api/v1/me/seen: a visible page that made no other request for PRESENCE_PING_MS says it is
// still here. `sessionOf` alone does it: it marks the player seen, writing only past SEEN_WRITE_MS.
import { awayOf } from '../db/profiles.ts';
import { HIDDEN_GRACE_MS, LEAVE_GRACE_MS, ONLINE_MS } from '../../api/friends.ts';
import { guard } from '../guard.ts';
import { ApiError, json, type RouteHandler } from '../http.ts';
import { sessionOf, sessionWith } from '../session.ts';
import { requireAccounts } from '../sign-in.ts';

/** How long the player stays online after `why` (absent: the page closed). */
function graceOf(request: Request): number {
  const why = new URL(request.url).searchParams.get('why');
  if (why === null) return LEAVE_GRACE_MS;
  if (why === 'hidden') return HIDDEN_GRACE_MS;
  throw new ApiError(400, 'bad_request', 'Say why as hidden, or not at all');
}

export const meAway: RouteHandler = async (request, context) => {
  requireAccounts(context);
  guard(request, ['POST']);
  const grace = graceOf(request);
  // One statement, and never a sign of life (`awayOf`): the mark only ever moves back here.
  await sessionWith(request, context, (reader) =>
    awayOf(context.deps.sql, reader, ONLINE_MS, grace),
  );
  return json(204, null);
};

export const meSeen: RouteHandler = async (request, context) => {
  requireAccounts(context);
  guard(request, ['POST']);
  await sessionOf(request, context);
  return json(204, null);
};
