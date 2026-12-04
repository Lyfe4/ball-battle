// Presence by ping (ADR 0099, addendum of 2026-12-02, `20261202120000_friend_presence.sql`): a
// friend not heard from for ONLINE_MS reads as offline; the seen mark is written at most every
// SEEN_WRITE_MS, so pings write little and poke nobody; a hidden page stays online HIDDEN_GRACE_MS
// and pokes nobody to say so; only a change of status pokes friends; and a reload never shows
// offline, not even to the sweep.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  HIDDEN_GRACE_MS,
  ONLINE_MS,
  REACHABLE_MS,
  SEEN_WRITE_MS,
  type FriendStatus,
  type InboxResponse,
} from '../api/friends.ts';
import { meInbox } from './routes/me.ts';
import {
  age,
  away,
  hidden,
  ping,
  pokedBy,
  seen,
  sweepAfter,
  withFriends,
} from './test/presence-support.ts';
import type { Player } from './test/series-support.ts';
import { adminSql, testDeps } from './test/support.ts';

const deps = testDeps();
const admin = adminSql();
let flagWas = false;

beforeAll(async () => {
  const [row] = await admin<{ enabled: boolean }[]>`
    select enabled from game.flags where name = 'poke'`;
  flagWas = row?.enabled ?? false;
  await admin`delete from game.rate_limits`;
});
beforeEach(async () => {
  await admin`update game.flags set enabled = true, changed_at = now() where name = 'poke'`;
});
afterAll(async () => {
  await admin`update game.flags set enabled = ${flagWas}, changed_at = now() where name = 'poke'`;
  await deps.sql.end();
  await admin.end();
});

/** How long ago the player's seen mark was written, in ms. */
async function markAge(player: Player): Promise<number> {
  const [row] = await admin<{ ms: number }[]>`
    select extract(epoch from now() - active_at)::float8 * 1000 as ms
    from game.profiles where user_id = ${player.userId}`;
  return row?.ms ?? Number.NaN;
}

/** `player`'s status as `watcher` reads it in the inbox. */
async function statusSeenBy(watcher: Player): Promise<FriendStatus | undefined> {
  const inbox = (await watcher.browser.call(meInbox, 'GET', '/api/v1/me/inbox'))
    .body as InboxResponse;
  return inbox.friends[0]?.status;
}

/** One player whose page is open, and a friend watching. */
async function pair() {
  const { player, friends } = await withFriends(deps, admin);
  const [watcher] = friends;
  if (watcher === undefined) throw new Error('No friend');
  await seen(player);
  return { player, watcher };
}

describe('presence by ping', () => {
  it('reads a friend as offline once not heard from for the online window, a minute', async () => {
    const { player, watcher } = await pair();
    await age(admin, player, ONLINE_MS - 2_000);
    expect(await statusSeenBy(watcher)).toBe('online');
    await age(admin, player, 3_000);
    expect(await statusSeenBy(watcher)).toBe('offline');
    expect(ONLINE_MS).toBe(60_000);
  });

  it('writes the seen mark at most every SEEN_WRITE_MS, however often the page asks', async () => {
    const { player } = await pair();
    await age(admin, player, SEEN_WRITE_MS - 2_000);
    const before = await markAge(player);
    expect((await ping(player)).status).toBe(204);
    expect(await markAge(player), 'inside the gap: not written').toBeGreaterThanOrEqual(before);
    await age(admin, player, 3_000);
    await ping(player);
    expect(await markAge(player), 'past it: written').toBeLessThan(1_000);
  });

  it('pokes nobody while a page pings, and its friends once when it comes back', async () => {
    const { player, watcher } = await pair();
    for (let i = 0; i < 5; i += 1) {
      await age(admin, player, SEEN_WRITE_MS + 5_000);
      expect(await pokedBy(admin, [watcher, player], () => ping(player))).toStrictEqual([[], []]);
    }
    await age(admin, player, ONLINE_MS + 1_000);
    expect(await pokedBy(admin, [watcher, player], () => ping(player))).toStrictEqual([
      ['friends'],
      [],
    ]);
  });

  it('keeps a hidden page online for its grace, poking nobody, then offline by the sweep', async () => {
    const { player, watcher } = await pair();
    expect(await pokedBy(admin, [watcher, player], () => hidden(player))).toStrictEqual([[], []]);
    expect(await markAge(player)).toBeGreaterThanOrEqual(ONLINE_MS - HIDDEN_GRACE_MS - 1_000);
    expect(await statusSeenBy(watcher)).toBe('online');
    // The grace ran out 5 s ago: the sweep pokes the friend once.
    // (Aging the mark by hand moves it back past the closing line: the player's own poke is a
    // side effect of the test, so only the friend is watched here.)
    const poked = await pokedBy(admin, [watcher], () =>
      sweepAfter(
        admin,
        (db) =>
          db`update game.profiles set active_at = active_at - ${`${String(HIDDEN_GRACE_MS + 5_000)} milliseconds`}::interval
            where user_id = ${player.userId}`,
      ),
    );
    expect(poked).toStrictEqual([['friends']]);
    expect(await statusSeenBy(watcher)).toBe('offline');
    // Shown again: the catch-up read marks the player seen, and the friend hears it once.
    expect(await pokedBy(admin, [watcher], () => seen(player))).toStrictEqual([['friends']]);
    expect(await statusSeenBy(watcher)).toBe('online');
  });

  it('shown again within the grace, a page writes its mark at once and pokes nobody', async () => {
    const { player, watcher } = await pair();
    await hidden(player);
    expect(await pokedBy(admin, [watcher, player], () => seen(player))).toStrictEqual([[], []]);
    expect(await markAge(player), 'the catch-up read always writes').toBeLessThan(1_000);
  });

  it('never moves the mark forward: a hidden page’s away landing after its close changes nothing', async () => {
    const { player } = await pair();
    await away(player);
    const closed = await markAge(player);
    await hidden(player);
    await away(player);
    expect(await markAge(player)).toBeGreaterThanOrEqual(closed);
  });

  it('a page reloaded again and again never reads as offline, not even to the sweep', async () => {
    const { player, watcher } = await pair();
    for (let i = 0; i < 4; i += 1) {
      // The reload: the page hidden and closed, the new page's first read.
      const poked = await pokedBy(admin, [watcher], async () => {
        await hidden(player);
        await away(player);
        await seen(player);
      });
      expect(poked).toStrictEqual([[]]);
      expect(await statusSeenBy(watcher)).toBe('online');
    }
    expect(
      await pokedBy(admin, [watcher], () => sweepAfter(admin, () => Promise.resolve())),
    ).toStrictEqual([[]]);
  });

  it('refuses an away whose reason it does not know', async () => {
    const { player } = await pair();
    const answer = await player.browser.call(
      (await import('./routes/away.ts')).meAway,
      'POST',
      '/api/v1/me/away?why=asleep',
    );
    expect(answer.status).toBe(400);
  });

  // ADR 0103: a page with no friend online doesn't ping, so its mark falls out of the online
  // window; the inbox's 300 s safety read keeps it within the reachable window.
  it('keeps the reachable window equal to the constant the page is held to', async () => {
    const [row] = await admin<{ ms: number }[]>`
      select extract(epoch from game.reachable_window())::float8 * 1000 as ms`;
    expect(row?.ms).toBe(REACHABLE_MS);
  });

  it('pokes a friend whose page went quiet but is still reachable when the player comes online, then both read online', async () => {
    const { player, watcher } = await pair();
    // Nobody was online: neither pinged; the watcher's safety read was a while ago.
    await age(admin, watcher, ONLINE_MS + 60_000);
    await age(admin, player, ONLINE_MS + 60_000);
    expect(await pokedBy(admin, [watcher], () => seen(player))).toStrictEqual([['friends']]);
    // The watcher's read (on that poke) marks them seen, which pokes the player back.
    expect(await pokedBy(admin, [player], () => statusSeenBy(watcher))).toStrictEqual([
      ['friends'],
    ]);
    expect(await statusSeenBy(watcher)).toBe('online');
    expect(await statusSeenBy(player)).toBe('online');
  });

  it('pokes no friend past the reachable window when the player comes online', async () => {
    const { player, watcher } = await pair();
    await age(admin, watcher, REACHABLE_MS + 5_000);
    await age(admin, player, ONLINE_MS + 60_000);
    expect(await pokedBy(admin, [watcher], () => seen(player))).toStrictEqual([[]]);
  });

  it('tells only friends online that the player went offline, never a quiet reachable one', async () => {
    const { player, watcher } = await pair();
    await age(admin, watcher, ONLINE_MS + 60_000);
    expect(
      await pokedBy(admin, [watcher], () =>
        sweepAfter(
          admin,
          (db) =>
            db`update game.profiles set active_at = now() - ${`${String(ONLINE_MS + 5_000)} milliseconds`}::interval
            where user_id = ${player.userId}`,
        ),
      ),
    ).toStrictEqual([[]]);
  });

  it('pokes a friend once in a transaction that reaches wide after narrow, or narrow after wide', async () => {
    const { player, watcher } = await pair();
    await seen(watcher);
    const both = (first: string, second: string) =>
      pokedBy(admin, [watcher], () =>
        admin.begin(async (db) => {
          await db`select game.poke_friends(${player.userId}, ${first}::interval)`;
          await db`select game.poke_friends(${player.userId}, ${second}::interval)`;
        }),
      );
    expect(await both('60 seconds', '330 seconds')).toStrictEqual([['friends']]);
    expect(await both('330 seconds', '60 seconds')).toStrictEqual([['friends']]);
  });
});
