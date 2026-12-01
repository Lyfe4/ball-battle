// POST /api/v1/me/away (ADR 0099): an account's page is closing (pagehide), so its friends see it
// go offline in seconds, not after the whole online window. Sent with `keepalive`, so it has no
// body and nobody reads the answer. Not a read: it writes one row and is never counted.
import { markAway } from '../db/profiles.ts';
import { LEAVE_GRACE_MS } from '../../api/friends.ts';
import { ONLINE_MS } from '../db/inbox.ts';
import { guard } from '../guard.ts';
import { json, type RouteHandler } from '../http.ts';
import { sessionOf } from '../session.ts';
import { requireAccounts } from '../sign-in.ts';

export const meAway: RouteHandler = async (request, context) => {
  requireAccounts(context);
  guard(request, ['POST']);
  const player = await sessionOf(request, context);
  if (player.account) await markAway(context.deps.sql, player.userId, ONLINE_MS, LEAVE_GRACE_MS);
  return json(204, null);
};
