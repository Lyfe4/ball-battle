// "Your picks" on the account (ADR 0102), against the local Supabase. Online rounds are counted
// from the series themselves, by each series' ruleset; bot rounds come as each device's running
// totals, kept at their highest, so a double send, a retry and an answer out of order each count
// once, and two devices count each their own. A device folded away is told so, never counted twice.
// Deleting the player (Forget me, Delete account, the sweep) leaves nothing; Switch to it gives the
// guest's progress to the account.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { DeviceTally, ProgressResponse } from '../../api/progress.ts';
import { foldIdleTallies, MOST_DEVICES, TALLY_IDLE_DAYS } from '../db/progress.ts';
import { INACTIVE_DAYS } from '../inactive.ts';
import { sweep } from '../sweep.ts';
import { newAccount } from '../test/friends-support.ts';
import { newEmail, nextCode } from '../test/mail.ts';
import { recordSupport } from '../test/record-support.ts';
import { newPlayer, userIdOf, type Player } from '../test/series-support.ts';
import { adminSql, testDeps } from '../test/support.ts';
import { authEmail, authEmailVerify, authSwitch } from './auth.ts';
import { me, meProgress } from './me.ts';

const deps = testDeps();
const admin = adminSql();
beforeAll(async () => {
  await admin`delete from game.rate_limits`;
});
afterAll(async () => {
  await deps.sql.end();
  await admin.end();
});

const { recordOf, played } = recordSupport(deps, admin);

const device = (): string => crypto.randomUUID();
const tally = (id: string, series: number, rounds: number, favoured: number, first = true) =>
  ({ device: id, series, rounds, favoured, first }) satisfies DeviceTally;

async function send(player: Player, sent: DeviceTally, facts: string[] = []) {
  const answer = await player.browser.call(meProgress, 'POST', '/api/v1/me/progress', {
    generation: 0,
    facts,
    tally: sent,
  });
  expect(answer.status, JSON.stringify(answer.body)).toBe(200);
  return (answer.body as ProgressResponse).tally;
}

const picksOf = async (player: Player) => (await recordOf(player)).picks;

async function rowsOf(userId: string): Promise<number> {
  const [row] = await admin<{ n: number }[]>`
    select (select count(*) from game.pick_tallies where user_id = ${userId})::int
      + (select count(*) from game.profiles where user_id = ${userId})::int as n`;
  return row?.n ?? -1;
}

describe('bot rounds, from each device (ADR 0102)', () => {
  it('count a double send, a retry and an older answer arriving late once', async () => {
    const sam = await newAccount(deps, admin);
    const phone = device();
    expect(await send(sam, tally(phone, 1, 3, 2))).toBe('ok');
    expect(await send(sam, tally(phone, 1, 3, 2))).toBe('ok');
    expect(await picksOf(sam)).toStrictEqual({ rounds: 3, favoured: 2 });
    // The next series, then the first one's retry arriving after it.
    expect(await send(sam, tally(phone, 2, 8, 4, false))).toBe('ok');
    expect(await send(sam, tally(phone, 1, 3, 2))).toBe('ok');
    expect(await picksOf(sam)).toStrictEqual({ rounds: 8, favoured: 4 });
  });

  it('count two devices each once, beside online rounds counted from the series', async () => {
    const sam = await newAccount(deps, admin);
    const jo = await newAccount(deps, admin);
    await send(sam, tally(device(), 1, 3, 1));
    await send(sam, tally(device(), 2, 5, 5));
    // Sam is side a: the archer, favoured against the balloon today, in all three rounds.
    await played(sam, jo, {
      status: 'finished',
      winner: 'a',
      rounds: { a: 2, b: 1 },
      balls: ['archer', 'balloon'],
    });
    expect(await picksOf(sam)).toStrictEqual({ rounds: 11, favoured: 9 });
    // The same rounds seen from Jo's side: never favoured, and Jo has no bot rounds.
    expect(await picksOf(jo)).toStrictEqual({ rounds: 3, favoured: 0 });
  });

  it('count an online round once (one row, however many devices watched it), and only once finished', async () => {
    const sam = await newAccount(deps, admin);
    const jo = await newAccount(deps, admin);
    await played(sam, jo, { status: 'void', winner: null, rounds: { a: 1, b: 0 } });
    expect(await picksOf(sam)).toStrictEqual({ rounds: 0, favoured: 0 });
    await played(sam, jo, {
      status: 'forfeit',
      winner: 'a',
      rounds: { a: 1, b: 0 },
      balls: ['archer', 'balloon'],
    });
    expect(await picksOf(sam)).toStrictEqual({ rounds: 1, favoured: 1 });
  });

  it("refuse a known device's totals once folded away, and take a new device's", async () => {
    const sam = await newAccount(deps, admin);
    const old = device();
    await send(sam, tally(old, 2, 6, 3));
    await admin`update game.pick_tallies set written_at = now() - make_interval(days => ${
      TALLY_IDLE_DAYS + 1
    }) where user_id = ${sam.userId}`;
    expect(await foldIdleTallies(deps.sql, 1000)).toBeGreaterThanOrEqual(1);
    expect(await picksOf(sam)).toStrictEqual({ rounds: 6, favoured: 3 });
    // The folded device writes again: refused, so its totals are never added twice.
    expect(await send(sam, tally(old, 3, 9, 4, false))).toBe('unknown');
    expect(await picksOf(sam)).toStrictEqual({ rounds: 6, favoured: 3 });
    // It starts a new id with what it never sent.
    expect(await send(sam, tally(device(), 1, 3, 1))).toBe('ok');
    expect(await picksOf(sam)).toStrictEqual({ rounds: 9, favoured: 4 });
  });

  it(`keep at most ${String(MOST_DEVICES)} devices apart, folding the longest idle`, async () => {
    const sam = await newAccount(deps, admin);
    for (let n = 0; n < MOST_DEVICES; n += 1) await send(sam, tally(device(), 1, 1, 1));
    await admin`update game.pick_tallies set written_at = now() - interval '1 day'
      where user_id = ${sam.userId}`;
    await send(sam, tally(device(), 1, 2, 0));
    const [row] = await admin<{ n: number; folded: number }[]>`
      select (select count(*)::int from game.pick_tallies where user_id = ${sam.userId}) as n,
        picks_rounds as folded from game.profiles where user_id = ${sam.userId}`;
    expect(row).toStrictEqual({ n: MOST_DEVICES, folded: 1 });
    expect(await picksOf(sam)).toStrictEqual({ rounds: MOST_DEVICES + 2, favoured: MOST_DEVICES });
  });
});

describe('deleting a player leaves no progress (ADR 0102)', () => {
  it('on Forget me and Delete account', async () => {
    const guest = await newPlayer(deps);
    const account = await newAccount(deps, admin);
    for (const player of [guest, account]) {
      await send(player, tally(device(), 1, 3, 1), ['hint:archer']);
      expect(await rowsOf(player.userId)).toBe(2);
      expect((await player.browser.call(me, 'DELETE', '/api/v1/me')).status).toBe(204);
      expect(await rowsOf(player.userId)).toBe(0);
    }
  });

  it('in the sweep of players long gone', async () => {
    const guest = await newPlayer(deps);
    await send(guest, tally(device(), 1, 3, 1), ['hint:archer']);
    await admin`update game.profiles set last_seen_at = now() - make_interval(days => ${
      INACTIVE_DAYS + 1
    }) where user_id = ${guest.userId}`;
    await sweep(deps);
    expect(await rowsOf(guest.userId)).toBe(0);
  });

  it('on Switch to it, which gives the account the guest’s progress first', async () => {
    const email = newEmail();
    const owner = await newPlayer(deps);
    const sent = await owner.browser.call(authEmail, 'POST', '/api/v1/auth/email', { email });
    expect(sent.status).toBe(202);
    const ownCode = await nextCode(email);
    await owner.browser.call(authEmailVerify, 'POST', '/api/v1/auth/email/verify', {
      code: ownCode,
    });
    const phone = device();
    await send(owner, tally(phone, 1, 2, 2), ['hint:venom']);

    const guest = await newPlayer(deps);
    const laptop = device();
    await send(guest, tally(laptop, 3, 7, 3), ['hint:archer', 'first:graduated']);
    await guest.browser.call(authEmail, 'POST', '/api/v1/auth/email', { email });
    const code = await nextCode(email, 1);
    await guest.browser.call(authEmailVerify, 'POST', '/api/v1/auth/email/verify', { code });
    const switched = await guest.browser.call(authSwitch, 'POST', '/api/v1/auth/switch', {});
    expect(switched.body).toStrictEqual({ outcome: 'signed_in' });
    expect(userIdOf(guest.browser.cookie ?? '')).toBe(owner.userId);

    expect(await rowsOf(guest.userId)).toBe(0);
    const [profile] = await admin<{ progress: string[] }[]>`
      select progress from game.profiles where user_id = ${owner.userId}`;
    expect(profile?.progress).toStrictEqual(['first:graduated', 'hint:archer', 'hint:venom']);
    expect(await picksOf(owner)).toStrictEqual({ rounds: 9, favoured: 5 });
    // The laptop, acknowledged under the guest, is known to the account: its next totals land.
    expect(await send(guest, tally(laptop, 4, 9, 4, false))).toBe('ok');
    expect(await picksOf(owner)).toStrictEqual({ rounds: 11, favoured: 6 });
  });
});
