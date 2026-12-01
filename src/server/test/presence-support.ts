// Friends' status in the database tests (ADR 0099): which pokes each player got while something
// ran, a player's requests (a read, a ping, a page closing or hidden), their seen mark aged, and the
// friend-status sweep run once over the last 10 s.
import type { Deps } from '../http.ts';
import type { Sql } from '../db.ts';
import { meAway, meSeen } from '../routes/away.ts';
import { me } from '../routes/me.ts';
import { befriend, newAccount } from './friends-support.ts';
import type { Player } from './series-support.ts';

export async function pokesOf(admin: Sql, userId: string): Promise<string[]> {
  const rows = await admin<{ event: string }[]>`
    select m.event from realtime.messages m
    join game.profiles p on m.topic = 'p:' || p.poke_key
    where p.user_id = ${userId}
    order by m.inserted_at`;
  return rows.map((row) => row.event);
}

/** What each player is poked with while `act` runs. */
export async function pokedBy(admin: Sql, players: readonly Player[], act: () => Promise<unknown>) {
  const before = await Promise.all(players.map((player) => pokesOf(admin, player.userId)));
  await act();
  const after = await Promise.all(players.map((player) => pokesOf(admin, player.userId)));
  return after.map((events, i) => events.slice(before[i]?.length ?? 0));
}

/** A request of the player's: their page is heard from (the seen mark, `markSeen`). */
export const seen = (player: Player) => player.browser.call(me, 'GET', '/api/v1/me');
export const away = (player: Player) => player.browser.call(meAway, 'POST', '/api/v1/me/away');
/** The player's page was hidden (another app, another tab). */
export const hidden = (player: Player) =>
  player.browser.call(meAway, 'POST', '/api/v1/me/away?why=hidden');
/** The player's visible page pings: it made no other request for a while. */
export const ping = (player: Player) => player.browser.call(meSeen, 'POST', '/api/v1/me/seen');

/** The seen mark `ms` older, as if that long went by with no request. */
export const age = (admin: Sql, player: Player, ms: number) =>
  admin`update game.profiles set active_at = active_at - ${`${String(ms)} milliseconds`}::interval
    where user_id = ${player.userId}`;

/**
 * Runs the sweep for the last 10 s after `prepare`, in one transaction that holds the sweep's row,
 * so pg_cron's own run (every 10 s) can't take the same moments first or again.
 */
export async function sweepAfter(
  admin: Sql,
  prepare: (db: Sql) => Promise<unknown>,
): Promise<void> {
  await admin.begin(async (db) => {
    await db`select 1 from game.friend_status_sweep for update`;
    await prepare(db as unknown as Sql);
    await db`update game.friend_status_sweep set swept_to = now() - interval '10 seconds'`;
    await db`select game.sweep_friend_status()`;
  });
}

/** An account whose page is open, and `count` friends of theirs whose pages are open too. */
export async function withFriends(deps: Deps, admin: Sql, count = 1) {
  const player = await newAccount(deps, admin);
  const friends: Player[] = [];
  for (let i = 0; i < count; i += 1) {
    const friend = await newAccount(deps, admin);
    await befriend(admin, player, friend);
    await seen(friend);
    friends.push(friend);
  }
  return { player, friends };
}
