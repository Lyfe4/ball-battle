// Live and by turns wait side by side (ADR 0089 addendum of 2026-11-29), against the local
// database: a live send calls off only the sender's older live challenge, never one by turns; a
// send by turns calls off nothing but an older challenge to the same friend (one thing per pair);
// the challenges by turns waiting count with the open series against the limit; and two sends at
// once on two instances keep both rules.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { CurrentMatchResponse } from '../../api/live.ts';
import type { InboxResponse } from '../../api/friends.ts';
import { errorOf } from '../../api/errors.ts';
import { MOST_OPEN_SERIES } from '../challenges.ts';
import { befriend, newAccount } from '../test/friends-support.ts';
import { tokenOf } from '../test/live-support.ts';
import { LINEUP_3, type Player } from '../test/series-support.ts';
import { adminSql, testDeps } from '../test/support.ts';
import { challenges } from './challenges.ts';
import { meInbox, meMatch } from './me.ts';

const deps = testDeps({ BALLBATTLE_TURNS: '1' });
/** A second function instance, with its own connection: two phones at once. */
const other = testDeps({ BALLBATTLE_TURNS: '1' });
const admin = adminSql();

beforeAll(async () => {
  await admin`delete from game.rate_limits`;
});
afterAll(async () => {
  await deps.sql.end();
  await other.sql.end();
  await admin.end();
});

const account = () => newAccount(deps, admin);

function challengeTo(from: Player, friend: string | undefined, live: boolean) {
  return from.browser.call(challenges, 'POST', '/api/v1/challenges', {
    format: 'reveal',
    bestOf: 3,
    requestId: crypto.randomUUID(),
    live,
    ...(live ? {} : { lineup: LINEUP_3.a }),
    ...(friend === undefined ? {} : { friend }),
  });
}
const tokensFor = async (player: Player) =>
  ((await player.browser.call(meInbox, 'GET', '/api/v1/me/inbox')).body as InboxResponse).invites
    .map((invite) => invite.token)
    .sort();
const matchOf = async (player: Player) =>
  ((await player.browser.call(meMatch, 'GET', '/api/v1/me/match')).body as CurrentMatchResponse)
    .match;
const onTwoPhones = (player: Player): Player => ({
  ...player,
  browser: player.browser.elsewhere(other),
});

/** Sam with friends Jo, Robin and Alex. */
async function sam3() {
  const sam = await account();
  const jo = await account();
  const robin = await account();
  const alex = await account();
  return {
    sam,
    jo,
    robin,
    alex,
    withJo: await befriend(admin, sam, jo),
    withRobin: await befriend(admin, sam, robin),
    withAlex: await befriend(admin, sam, alex),
  };
}

describe('live and by turns wait side by side', () => {
  it('a live send leaves a challenge by turns to another friend waiting', async () => {
    const { sam, jo, robin, withJo, withRobin } = await sam3();
    const turns = tokenOf(await challengeTo(sam, withJo, false));
    const live = await challengeTo(sam, withRobin, true);
    expect(live.status).toBe(201);
    expect(await tokensFor(jo)).toStrictEqual([turns]);
    expect(await tokensFor(robin)).toStrictEqual([tokenOf(live)]);
    expect(await matchOf(sam)).toMatchObject({ kind: 'lobby', token: tokenOf(live) });
  });

  it('a send by turns leaves the live lobby waiting, and its friend’s banner up', async () => {
    const { sam, jo, robin, withJo, withRobin } = await sam3();
    const live = tokenOf(await challengeTo(sam, withRobin, true));
    const turns = await challengeTo(sam, withJo, false);
    expect(turns.status).toBe(201);
    expect(await tokensFor(robin)).toStrictEqual([live]);
    expect(await tokensFor(jo)).toStrictEqual([tokenOf(turns)]);
    expect(await matchOf(sam)).toMatchObject({ kind: 'lobby', token: live });
  });

  it('challenges by turns to different friends all wait', async () => {
    const { sam, jo, robin, withJo, withRobin } = await sam3();
    const toJo = tokenOf(await challengeTo(sam, withJo, false));
    const toRobin = tokenOf(await challengeTo(sam, withRobin, false));
    expect(await tokensFor(jo)).toStrictEqual([toJo]);
    expect(await tokensFor(robin)).toStrictEqual([toRobin]);
  });

  it('a second live challenge still calls off the first', async () => {
    const { sam, jo, robin, withJo, withRobin } = await sam3();
    await challengeTo(sam, withJo, true);
    const second = tokenOf(await challengeTo(sam, withRobin, true));
    expect(await tokensFor(jo)).toStrictEqual([]);
    expect(await tokensFor(robin)).toStrictEqual([second]);
  });

  it('a new challenge to the same friend replaces the old one, either kind', async () => {
    const { sam, jo, withJo } = await sam3();
    await challengeTo(sam, withJo, false);
    const live = tokenOf(await challengeTo(sam, withJo, true));
    expect(await tokensFor(jo)).toStrictEqual([live]);
    const turns = tokenOf(await challengeTo(sam, withJo, false));
    expect(await tokensFor(jo)).toStrictEqual([turns]);
  });

  it('the ones by turns waiting count against the open limit; a replacement does not', async () => {
    expect(MOST_OPEN_SERIES).toBe(3);
    const { sam, withJo, withRobin, withAlex } = await sam3();
    await challengeTo(sam, withJo, false);
    await challengeTo(sam, withRobin, false);
    await challengeTo(sam, withAlex, false);
    // A fourth by turns (a link) is refused; a live one and a new one to Jo are not.
    const fourth = await challengeTo(sam, undefined, false);
    expect(errorOf(fourth.body)?.code).toBe('too_many_series');
    expect((await challengeTo(sam, undefined, true)).status).toBe(201);
    expect((await challengeTo(sam, withJo, false)).status).toBe(201);
  });

  it('a live send and a send by turns at once on two instances both stand', async () => {
    const { sam, jo, robin, withJo, withRobin } = await sam3();
    const [turns, live] = await Promise.all([
      challengeTo(sam, withJo, false),
      challengeTo(onTwoPhones(sam), withRobin, true),
    ]);
    expect([turns.status, live.status]).toStrictEqual([201, 201]);
    expect(await tokensFor(jo)).toStrictEqual([tokenOf(turns)]);
    expect(await tokensFor(robin)).toStrictEqual([tokenOf(live)]);
  });

  it('two sends by turns to one friend at once leave one', async () => {
    const { sam, jo, withJo } = await sam3();
    const both = await Promise.all([
      challengeTo(sam, withJo, false),
      challengeTo(onTwoPhones(sam), withJo, false),
    ]);
    expect(both.map((answer) => answer.status)).toStrictEqual([201, 201]);
    expect(await tokensFor(jo)).toHaveLength(1);
  });
});
