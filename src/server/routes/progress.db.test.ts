// What a player has seen, on their profile (ADR 0102), against the local Supabase: one statement
// unions facts in under the row lock, so a repeat, a retry and two devices at once each land once;
// "Show all tips again" starts a new generation that an older device can't write into; a write is
// counted per player, pokes nobody and never moves the player's online mark.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { errorOf } from '../../api/errors.ts';
import { MOST_FACTS_KEPT, type ProgressResponse } from '../../api/progress.ts';
import type { PlayerResponse } from '../../api/session.ts';
import { LIMITS } from '../rate-limit.ts';
import { newAccount } from '../test/friends-support.ts';
import { newPlayer, type Player } from '../test/series-support.ts';
import { adminSql, testDeps } from '../test/support.ts';
import { me, meProgress } from './me.ts';
import { session } from './session.ts';

const deps = testDeps();
const other = testDeps();
const admin = adminSql();
beforeAll(async () => {
  await admin`delete from game.rate_limits`;
});
afterAll(async () => {
  await deps.sql.end();
  await other.sql.end();
  await admin.end();
});

const write = (player: Player, body: unknown) =>
  player.browser.call(meProgress, 'POST', '/api/v1/me/progress', body);

async function wrote(player: Player, body: unknown): Promise<ProgressResponse> {
  const answer = await write(player, body);
  expect(answer.status, JSON.stringify(answer.body)).toBe(200);
  return answer.body as ProgressResponse;
}

async function meOf(player: Player): Promise<PlayerResponse> {
  const answer = await player.browser.call(me, 'GET', '/api/v1/me');
  expect(answer.status).toBe(200);
  return answer.body as PlayerResponse;
}

/** The row's version: unchanged when a statement wrote nothing. */
async function versionOf(player: Player): Promise<string> {
  const [row] = await admin<{ xmin: string }[]>`
    select xmin::text from game.profiles where user_id = ${player.userId}`;
  return row?.xmin ?? '';
}

describe('POST /me/progress (ADR 0102)', () => {
  it("unions a guest's facts in, answers the whole set, and /me reads it back", async () => {
    const guest = await newPlayer(deps);
    expect((await meOf(guest)).progress).toStrictEqual({ generation: 0, facts: [] });
    expect(
      await wrote(guest, { generation: 0, facts: ['hint:archer', 'first:graduated'] }),
    ).toEqual({ generation: 0, facts: ['first:graduated', 'hint:archer'] });
    expect(await wrote(guest, { generation: 0, facts: ['hint:venom', 'hint:archer'] })).toEqual({
      generation: 0,
      facts: ['first:graduated', 'hint:archer', 'hint:venom'],
    });
    expect((await meOf(guest)).progress).toStrictEqual({
      generation: 0,
      facts: ['first:graduated', 'hint:archer', 'hint:venom'],
    });
  });

  it('writes nothing at all for a repeat or a retry: nothing new', async () => {
    const guest = await newPlayer(deps);
    const body = { generation: 0, facts: ['hint:archer', 'ready:archer|brawler'] };
    await wrote(guest, body);
    const before = await versionOf(guest);
    expect(await wrote(guest, body)).toEqual({ generation: 0, facts: [...body.facts] });
    expect(await wrote(guest, { generation: 0, facts: ['hint:archer'] })).toEqual({
      generation: 0,
      facts: [...body.facts],
    });
    expect(await versionOf(guest)).toBe(before);
  });

  it('lands both of two devices writing at once', async () => {
    const account = await newAccount(deps, admin);
    const there = account.browser.elsewhere(other);
    const facts = (prefix: string) =>
      Array.from({ length: 40 }, (_, index) => `hint:${prefix}${String(index)}`);
    const [a, b] = await Promise.all([
      write(account, { generation: 0, facts: facts('a') }),
      there.call(meProgress, 'POST', '/api/v1/me/progress', { generation: 0, facts: facts('b') }),
    ]);
    expect([a.status, b.status]).toStrictEqual([200, 200]);
    expect((await meOf(account)).progress?.facts).toHaveLength(80);
  });

  it('starts a new generation on a reset, which an older device can never write into', async () => {
    const account = await newAccount(deps, admin);
    await wrote(account, { generation: 0, facts: ['hint:archer', 'first:done'] });
    expect(await wrote(account, { generation: 0, facts: [], reset: true })).toEqual({
      generation: 1,
      facts: [],
    });
    // A device that last synced before the reset: nothing written, the new generation answered.
    const before = await versionOf(account);
    expect(await wrote(account, { generation: 0, facts: ['hint:archer'] })).toEqual({
      generation: 1,
      facts: [],
    });
    expect(await versionOf(account)).toBe(before);
    // A stale reset changes nothing either.
    expect(await wrote(account, { generation: 0, facts: [], reset: true })).toEqual({
      generation: 1,
      facts: [],
    });
    expect(await wrote(account, { generation: 1, facts: ['hint:venom'] })).toEqual({
      generation: 1,
      facts: ['hint:venom'],
    });
  });

  it('refuses facts off the pattern, and a reset that carries facts', async () => {
    const guest = await newPlayer(deps);
    for (const body of [
      { generation: 0, facts: ['hint:archer', 'name:Sam'] },
      { generation: 0, facts: ['hint:<script>'] },
      { generation: -1, facts: [] },
      { generation: 0, facts: ['hint:archer'], reset: true },
      { generation: 0, facts: Array.from({ length: 851 }, (_, i) => `hint:b${String(i)}`) },
      {
        generation: 0,
        facts: [],
        tally: { device: 'not-a-uuid', series: 1, rounds: 1, favoured: 0 },
      },
    ]) {
      const answer = await write(guest, body);
      expect(answer.status, JSON.stringify(body).slice(0, 80)).toBe(400);
    }
    expect((await meOf(guest)).progress?.facts).toStrictEqual([]);
  });

  it('answers progress_full past the cap, and keeps what it has', async () => {
    const guest = await newPlayer(deps);
    const full = Array.from({ length: MOST_FACTS_KEPT }, (_, i) => `hint:f${String(i)}`);
    await admin`update game.profiles set progress = ${full}::text[] where user_id = ${guest.userId}`;
    const answer = await write(guest, { generation: 0, facts: ['hint:one-more'] });
    expect([answer.status, errorOf(answer.body)?.code]).toStrictEqual([400, 'progress_full']);
    expect((await meOf(guest)).progress?.facts).toHaveLength(MOST_FACTS_KEPT);
  });

  it('refuses a session that has ended: nothing written', async () => {
    const guest = await newPlayer(deps);
    const kept = guest.browser.elsewhere(deps);
    expect((await guest.browser.call(session, 'DELETE', '/api/v1/session')).status).toBe(204);
    const answer = await kept.call(meProgress, 'POST', '/api/v1/me/progress', {
      generation: 0,
      facts: ['hint:archer'],
    });
    expect(answer.status).toBe(401);
    const [row] = await admin<{ progress: string[] }[]>`
      select progress from game.profiles where user_id = ${guest.userId}`;
    expect(row?.progress).toStrictEqual([]);
  });

  it('is counted per player, and writes nothing once over the limit', async () => {
    const guest = await newPlayer(deps);
    const neighbour = await newPlayer(deps);
    await admin`
      insert into game.rate_limits (subject, bucket, window_start, count)
      values (${guest.userId}, ${LIMITS.progress.bucket},
        date_bin(${`${String(LIMITS.progress.windowSeconds)} seconds`}::interval, now(),
          timestamptz '2000-01-01'), ${LIMITS.progress.max})`;
    const refused = await write(guest, { generation: 0, facts: ['hint:archer'] });
    expect([refused.status, errorOf(refused.body)?.code]).toStrictEqual([429, 'rate_limited']);
    expect((await meOf(guest)).progress?.facts).toStrictEqual([]);
    // Someone else on the same network is not held up.
    expect((await write(neighbour, { generation: 0, facts: ['hint:archer'] })).status).toBe(200);
  });

  it("never touches the player's online mark, and pokes nobody", async () => {
    const account = await newAccount(deps, admin);
    const friend = await newAccount(deps, admin);
    await admin`
      insert into game.friendships (low, high, requested_by, accepted_at)
      values (least(${account.userId}::uuid, ${friend.userId}::uuid),
        greatest(${account.userId}::uuid, ${friend.userId}::uuid), ${account.userId}, now())`;
    await admin`update game.profiles set active_at = now() - interval '5 minutes'
      where user_id = ${account.userId}`;
    const [before] = await admin<{ active_at: Date; pokes: number }[]>`
      select active_at, (select count(*)::int from realtime.messages) as pokes
      from game.profiles where user_id = ${account.userId}`;
    await wrote(account, { generation: 0, facts: ['hint:archer'] });
    await wrote(account, { generation: 0, facts: [], reset: true });
    const [after] = await admin<{ active_at: Date; pokes: number }[]>`
      select active_at, (select count(*)::int from realtime.messages) as pokes
      from game.profiles where user_id = ${account.userId}`;
    expect(after?.active_at).toStrictEqual(before?.active_at);
    expect(after?.pokes).toBe(before?.pokes);
  });
});
