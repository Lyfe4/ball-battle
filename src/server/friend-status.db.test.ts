// Friends' status by poke (ADR 0099, `20261201120000_friend_status_pokes.sql`): a change in what a
// player's friends see of them pokes each friend whose page is open with `friends`, once; a
// heartbeat pokes nobody; a page closed on purpose and reloaded within the grace pokes nobody; and
// what the clock alone changes is poked by the sweep, once. Read from `realtime.messages`.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AWAY_AFTER_MS, GRACE_MS, LOBBY_SEEN_MS } from '../api/live.ts';
import type { Sql } from './db.ts';
import { LEAVE_GRACE_MS } from '../api/friends.ts';
import { ONLINE_MS, PICK_SLACK_MS } from './db/inbox.ts';
import { meAway } from './routes/away.ts';
import { challengeOne } from './routes/challenges.ts';
import { me, meInbox } from './routes/me.ts';
import { befriend, makeAccount, newAccount } from './test/friends-support.ts';
import type { InboxResponse } from '../api/friends.ts';
import { acceptLink, newLive, sendLive, tokenOf } from './test/live-support.ts';
import { read, type Player } from './test/series-support.ts';
import { adminSql, testDeps } from './test/support.ts';

const deps = testDeps();
const admin = adminSql();
let flagWas = false;

const setFlag = (on: boolean) =>
  admin`update game.flags set enabled = ${on}, changed_at = now() where name = 'poke'`;

beforeAll(async () => {
  const [row] = await admin<{ enabled: boolean }[]>`
    select enabled from game.flags where name = 'poke'`;
  flagWas = row?.enabled ?? false;
  await admin`delete from game.rate_limits`;
});
beforeEach(async () => {
  await setFlag(true);
});
afterAll(async () => {
  await setFlag(flagWas);
  await deps.sql.end();
  await admin.end();
});

async function pokesOf(userId: string): Promise<string[]> {
  const rows = await admin<{ event: string }[]>`
    select m.event from realtime.messages m
    join game.profiles p on m.topic = 'p:' || p.poke_key
    where p.user_id = ${userId}
    order by m.inserted_at`;
  return rows.map((row) => row.event);
}

/** What each player is poked with while `act` runs. */
async function pokedBy(players: readonly Player[], act: () => Promise<unknown>) {
  const before = await Promise.all(players.map((player) => pokesOf(player.userId)));
  await act();
  const after = await Promise.all(players.map((player) => pokesOf(player.userId)));
  return after.map((events, i) => events.slice(before[i]?.length ?? 0));
}

/** A request of the player's: their page is heard from (the seen mark, `markSeen`). */
const seen = (player: Player) => player.browser.call(me, 'GET', '/api/v1/me');
const away = (player: Player) => player.browser.call(meAway, 'POST', '/api/v1/me/away');

/** The seen mark `ms` older, as if that long went by with no request. */
const age = (player: Player, ms: number) =>
  admin`update game.profiles set active_at = active_at - ${`${String(ms)} milliseconds`}::interval
    where user_id = ${player.userId}`;

/**
 * Runs the sweep for the last 10 s after `prepare`, in one transaction that holds the sweep's row,
 * so pg_cron's own run (every 10 s) can't take the same moments first or again.
 */
async function sweepAfter(prepare: (db: Sql) => Promise<unknown>): Promise<void> {
  await admin.begin(async (db) => {
    await db`select 1 from game.friend_status_sweep for update`;
    await prepare(db as unknown as Sql);
    await db`update game.friend_status_sweep set swept_to = now() - interval '10 seconds'`;
    await db`select game.sweep_friend_status()`;
  });
}

/** An account whose page is open, and `count` friends of theirs whose pages are open too. */
async function withFriends(count = 1) {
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

describe("a friend's status by poke", () => {
  it('keeps its windows equal to the constants the status and the page read', async () => {
    const [row] = await admin<{ online: number; presence: number; lobby: number; slack: number }[]>`
      select extract(epoch from game.online_window())::float8 * 1000 as online,
        extract(epoch from game.presence_window())::float8 * 1000 as presence,
        extract(epoch from game.lobby_window())::float8 * 1000 as lobby,
        extract(epoch from game.pick_slack())::float8 * 1000 as slack`;
    expect(row).toStrictEqual({
      online: ONLINE_MS,
      presence: AWAY_AFTER_MS + GRACE_MS,
      lobby: LOBBY_SEEN_MS,
      slack: PICK_SLACK_MS,
    });
  });

  it('pokes each friend whose page is open when the player comes online, and no one else', async () => {
    const { player, friends } = await withFriends();
    const [watching] = friends;
    const closed = await newAccount(deps, admin);
    await befriend(admin, player, closed);
    const stranger = await newAccount(deps, admin);
    await seen(stranger);
    if (watching === undefined) throw new Error('No friend');
    expect(await pokedBy([watching, closed, stranger], () => seen(player))).toStrictEqual([
      ['friends'],
      [],
      [],
    ]);
  });

  it('pokes nobody on a heartbeat: a seen mark inside the window', async () => {
    const { player, friends } = await withFriends();
    await seen(player);
    // Old enough for the seen mark to be written again (every 30 s), still inside the window.
    await age(player, ONLINE_MS - 20_000);
    expect(await pokedBy(friends, () => seen(player))).toStrictEqual([[]]);
  });

  it('pokes once a player offline past the window comes back', async () => {
    const { player, friends } = await withFriends();
    await seen(player);
    await age(player, ONLINE_MS + 1_000);
    expect(await pokedBy(friends, () => seen(player))).toStrictEqual([['friends']]);
  });

  it('a page closed and reloaded within the grace pokes no friend', async () => {
    const { player, friends } = await withFriends();
    await seen(player);
    // The player's own other pages hear it, and read, which marks them seen again.
    expect(await pokedBy([player, ...friends], () => away(player))).toStrictEqual([['inbox'], []]);
    expect(await pokedBy(friends, () => seen(player))).toStrictEqual([[]]);
    const [row] = await admin<{ online: boolean }[]>`
      select active_at > now() - game.online_window() - interval '1 second' as online
      from game.profiles where user_id = ${player.userId}`;
    expect(row?.online, 'the reload marked the player seen again').toBe(true);
  });

  it('a page closed for good is poked offline by the sweep once its grace runs out, once', async () => {
    const { player, friends } = await withFriends(2);
    await seen(player);
    expect(await pokedBy(friends, () => away(player))).toStrictEqual([[], []]);
    // The grace ran out 5 s ago.
    const poked = await pokedBy(friends, () =>
      sweepAfter(
        (db) =>
          db`update game.profiles set active_at = active_at - ${`${String(LEAVE_GRACE_MS + 5_000)} milliseconds`}::interval
            where user_id = ${player.userId}`,
      ),
    );
    expect(poked).toStrictEqual([['friends'], ['friends']]);
    // The next run starts where that one ended: nothing twice.
    expect(await pokedBy(friends, () => admin`select game.sweep_friend_status()`)).toStrictEqual([
      [],
      [],
    ]);
  });

  it('pokes the sender’s friends when a live lobby opens and when it is cancelled', async () => {
    const { player, friends } = await withFriends();
    await seen(player);
    let token = '';
    expect(
      await pokedBy(friends, async () => {
        token = tokenOf(await sendLive(player));
      }),
    ).toStrictEqual([['friends']]);
    expect(
      await pokedBy(friends, () =>
        player.browser.call(challengeOne, 'POST', `/api/v1/challenges/${token}/cancel`, {}),
      ),
    ).toStrictEqual([['friends']]);
  });

  it('pokes a live player’s friends when they are heard from again, never on the heartbeat', async () => {
    const { id, players } = await newLive(deps);
    await makeAccount(admin, players.a);
    const friend = await newAccount(deps, admin);
    await befriend(admin, players.a, friend);
    await seen(friend);
    await read(players.a, id);
    expect(await pokedBy([friend], () => read(players.a, id))).toStrictEqual([[]]);
    await admin`update game.presence set seen_at = seen_at - interval '40 seconds'
      where series_id = ${id} and side = 'a'`;
    expect(await pokedBy([friend], () => read(players.a, id))).toStrictEqual([['friends']]);
  });

  it('pokes each player’s friends once per transaction, however many changes it makes', async () => {
    const { player, friends } = await withFriends();
    expect(
      await pokedBy(friends, () =>
        admin.begin(async (db) => {
          await db`select game.poke_friends(${player.userId})`;
          await db`select game.poke_friends(${player.userId})`;
        }),
      ),
    ).toStrictEqual([['friends']]);
  });

  it('pokes nobody with pokes switched off', async () => {
    const { player, friends } = await withFriends();
    await seen(player);
    await age(player, ONLINE_MS + 1_000);
    await setFlag(false);
    expect(await pokedBy(friends, () => seen(player))).toStrictEqual([[]]);
  });

  it('reads a friend drafting past the start’s first deadline as in a match, until the pick clock runs out', async () => {
    const { player, friends } = await withFriends();
    const [watching] = friends;
    if (watching === undefined) throw new Error('No friend');
    const opponent = await newAccount(deps, admin);
    await acceptLink(opponent, tokenOf(await sendLive(player)));
    const statusOf = async () => {
      const inbox = (await watching.browser.call(meInbox, 'GET', '/api/v1/me/inbox'))
        .body as InboxResponse;
      return inbox.friends[0]?.status;
    };
    await admin`update game.starts set agreed_at = now() - interval '1 minute',
      deadline_at = now() - interval '1 second',
      pick_deadline_at = now() + interval '5 seconds'
      where ${player.userId} in (player_a, player_b) and series_id is null`;
    expect(await statusOf()).toBe('in_a_match');
    await admin`update game.starts set pick_deadline_at = now() - ${`${String(PICK_SLACK_MS + 1_000)} milliseconds`}::interval
      where ${player.userId} in (player_a, player_b) and series_id is null`;
    expect(await statusOf(), 'a draft both left').toBe('online');
  });
});
