// The live draft (ADR 0095 phase 2), against the local database: a live challenge accepted opens a
// draft; both players pick in turns on one clock, every pick public; a pick that runs out is taken
// at random as of its deadline on a read, a pick or the sweep; the last pick makes the series under
// the draft's own toss. A player who never opened it loses by `start_missed`, one who leaves by
// `left`. Retries, double taps and two hosts at once change nothing twice.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Accepted } from '../../api/challenges.ts';
import { errorOf } from '../../api/errors.ts';
import { DRAFT_ARRIVE_MS, DRAFT_LEAD_MS, DRAFT_PICK_MS, type StartView } from '../../api/start.ts';
import { CURRENT_RULESET, rulesetSim } from '../rulesets.ts';
import { startsToSettle } from '../db/starts.ts';
import { settleStart } from '../start-settle.ts';
import {
  draftAll,
  firstFree,
  orderOf,
  pickIn,
  startView,
  travelDraft,
} from '../test/draft-support.ts';
import { acceptLink, sendLive, tokenOf } from '../test/live-support.ts';
import { newPlayer, read, type Player } from '../test/series-support.ts';
import { adminSql, testDeps } from '../test/support.ts';
import { startOne } from './starts.ts';

const deps = testDeps();
/** A second function instance, with its own connection. */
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

const code = (body: unknown) => errorOf(body)?.code;

/**
 * The sweep's part for start `id`: it is among the starts the sweep settles, and settled as the
 * sweep settles each. (The whole sweep settles every test file's starts at once: too slow here.)
 */
async function sweepOne(id: string): Promise<void> {
  expect(await startsToSettle(deps.sql, 10_000)).toContain(id);
  await settleStart(deps.sql, deps.config, id);
}

/** Two players, a live challenge accepted: its drafted start. */
async function agreed() {
  const players = { a: await newPlayer(deps), b: await newPlayer(deps) };
  const accepted = await acceptLink(players.b, tokenOf(await sendLive(players.a)));
  const { startId } = accepted.body as Accepted;
  if (startId === null) throw new Error('No start');
  return { players, id: startId };
}

const seriesRow = async (id: string | null) => {
  const [row] = await admin<
    { draft_size: number | null; lineup_a: string[]; lineup_b: string[]; live: boolean }[]
  >`select draft_size, lineup_a, lineup_b, live from game.series where id = ${id ?? ''}`;
  return row;
};

describe('a live challenge accepted under a ruleset with the draft', () => {
  it('opens a draft: its size, who picks first, the first pick’s clock and the arrival', async () => {
    const { players, id } = await agreed();
    const seen = await startView(players.a, id);
    expect(seen.drafted).toMatchObject({ size: 4, picks: [], auto: [] });
    expect(seen.drafted?.first).toMatch(/^[ab]$/);
    const firstPickMs = (seen.drafted?.pickBy ?? 0) - seen.now;
    expect(firstPickMs).toBeGreaterThan(DRAFT_LEAD_MS + DRAFT_PICK_MS - 5_000);
    expect(firstPickMs).toBeLessThanOrEqual(DRAFT_LEAD_MS + DRAFT_PICK_MS);
    expect(seen.deadline - seen.now).toBeLessThanOrEqual(DRAFT_ARRIVE_MS);
    expect(seen.deadline - seen.now).toBeGreaterThan(DRAFT_ARRIVE_MS - 5_000);
    // Not the old way: no lineup move on a draft.
    const lock = await players.a.browser.call(startOne, 'POST', `/api/v1/starts/${id}`, {
      lineup: ['storm'],
      lock: false,
      seq: 1,
    });
    expect(lock.status).toBe(409);
  });

  it('counts as the live match of both players (in_a_match), and between the two (one at a time)', async () => {
    const { players } = await agreed();
    for (const player of [players.a, players.b]) {
      const again = await sendLive(player);
      expect(again.status).toBe(409);
      expect(code(again.body)).toBe('in_a_match');
    }
  });
});

describe('the draft', () => {
  it('takes picks in turn, every one public to both, and refuses one out of turn or taken', async () => {
    const { players, id } = await agreed();
    const view = await startView(players.a, id);
    const order = await orderOf(view);
    const first = order[0] ?? 'a';
    const waiting = first === 'a' ? players.b : players.a;
    const ball = await firstFree(view);
    const early = await pickIn(waiting, id, ball, 0);
    expect(early.status).toBe(409);
    expect(code(early.body)).toBe('not_your_turn');
    const taken = await pickIn(players[first], id, ball, 0);
    expect((taken.body as StartView).drafted?.picks).toStrictEqual([ball]);
    // The other sees it at once, with the next pick's clock started from it.
    const seen = await startView(waiting, id);
    expect(seen.drafted?.picks).toStrictEqual([ball]);
    expect((seen.drafted?.pickBy ?? 0) - seen.now).toBeGreaterThan(DRAFT_PICK_MS - 5_000);
    const second = order[1] ?? 'b';
    const again = await pickIn(players[second], id, ball, 1);
    expect(again.status).toBe(400);
    expect((await pickIn(players[second], id, 'nope', 1)).status).toBe(400);
  });

  it('changes nothing on a double tap or a stale pick', async () => {
    const { players, id } = await agreed();
    const view = await startView(players.a, id);
    const first = (await orderOf(view))[0] ?? 'a';
    const ball = await firstFree(view);
    await pickIn(players[first], id, ball, 0);
    const twice = await pickIn(players[first], id, ball, 0);
    expect(twice.status).toBe(200);
    expect((twice.body as StartView).drafted?.picks).toStrictEqual([ball]);
  });

  it('writes one pick when the same pick arrives on two hosts at once', async () => {
    const { players, id } = await agreed();
    const view = await startView(players.a, id);
    const first = (await orderOf(view))[0] ?? 'a';
    const here = players[first];
    const there = { ...here, browser: here.browser.elsewhere(other) };
    const { ROSTER } = await rulesetSim(CURRENT_RULESET);
    const [one, two] = await Promise.all([
      pickIn(here, id, ROSTER[0] ?? '', 0),
      pickIn(there, id, ROSTER[1] ?? '', 0),
    ]);
    expect([one.status, two.status]).toStrictEqual([200, 200]);
    const picks = (await startView(players.a, id)).drafted?.picks ?? [];
    expect(picks).toHaveLength(1);
  });

  it('makes the series from the picks in order under the draft’s own toss', async () => {
    const { players, id } = await agreed();
    const done = await draftAll(players, id);
    expect(done.seriesId).not.toBeNull();
    expect(done.drafted?.picks).toHaveLength(8);
    expect(done.drafted?.pickBy).toBeNull();
    const order = await orderOf(done);
    const row = await seriesRow(done.seriesId);
    expect(row).toMatchObject({ draft_size: 4, live: true });
    expect(row?.lineup_a).toStrictEqual(
      (done.drafted?.picks ?? []).filter((_, index) => order[index] === 'a'),
    );
    // Both were on the draft: the match starts at once, round 1 with no second coin toss.
    const series = await read(players.a, done.seriesId ?? '');
    expect(series.draftSize).toBe(4);
    expect(series.live?.startedAt).not.toBeNull();
    expect(series.live?.opensAt).toBe(series.live?.startedAt);
    // The other side shows first in round 1 (ADR 0095): the series' toss is the draft's.
    const sim = await rulesetSim(CURRENT_RULESET);
    const toss = series.revealed.find((seed) => seed.purpose === 'toss')?.seed ?? -1;
    expect(toss).toBeGreaterThanOrEqual(0);
    expect(sim.firstDrafterOf({ seed: 0, seeds: { rounds: [], toss } })).toBe(done.drafted?.first);
    // A pick after the end changes nothing.
    const after = await pickIn(players.a, id, 'storm', 8);
    expect((after.body as StartView).drafted?.picks).toStrictEqual(done.drafted?.picks);
  });
});

describe('the draft’s clock', () => {
  it('takes a pick that ran out at random, on a read', async () => {
    const { players, id } = await agreed();
    await startView(players.a, id);
    await startView(players.b, id);
    await travelDraft(admin, id, DRAFT_LEAD_MS + DRAFT_PICK_MS + DRAFT_PICK_MS / 2);
    const seen = await startView(players.b, id);
    expect(seen.drafted?.picks).toHaveLength(1);
    expect(seen.drafted?.auto).toStrictEqual([0]);
    expect(seen.seriesId).toBeNull();
  });

  it('settles first when a pick comes after its deadline: the late pick never goes in', async () => {
    const { players, id } = await agreed();
    const view = await startView(players.a, id);
    await startView(players.b, id);
    const first = (await orderOf(view))[0] ?? 'a';
    await travelDraft(admin, id, DRAFT_LEAD_MS + DRAFT_PICK_MS + 1);
    const late = await pickIn(players[first], id, 'storm', 0);
    expect(late.status).toBe(200);
    const picks = (late.body as StartView).drafted;
    expect(picks?.auto).toStrictEqual([0]);
    expect(picks?.picks).toHaveLength(1);
  });

  it('finishes a draft nobody reads in the sweep, both having opened it', async () => {
    const { players, id } = await agreed();
    await startView(players.a, id);
    await startView(players.b, id);
    await travelDraft(admin, id, DRAFT_LEAD_MS + 8 * DRAFT_PICK_MS + 1);
    await sweepOne(id);
    const [row] = await admin<{ series_id: string | null }[]>`
      select series_id from game.starts where id = ${id}`;
    const series = await read(players.a, row?.series_id ?? '');
    expect(series.status).toBe('open');
    expect(series.lineups.a).toHaveLength(4);
  });

  it('forfeits by start_missed only a player who never opened the draft', async () => {
    const { players, id } = await agreed();
    await startView(players.a, id);
    await travelDraft(admin, id, DRAFT_ARRIVE_MS + 1);
    // B reads only now, after the arrival deadline: too late to count as opened.
    const made = await startView(players.b, id);
    expect(made).toMatchObject({ missed: ['b'] });
    const series = await read(players.a, made.seriesId ?? '');
    expect(series).toMatchObject({ status: 'forfeit', winner: 'a' });
    expect(series.live?.endReason).toBe('start_missed');
  });

  it('wins nobody when neither opened it, settled by the sweep', async () => {
    const { players, id } = await agreed();
    await travelDraft(admin, id, DRAFT_ARRIVE_MS + 1);
    await sweepOne(id);
    const [row] = await admin<{ series_id: string | null }[]>`
      select series_id from game.starts where id = ${id}`;
    expect(await read(players.a, row?.series_id ?? '')).toMatchObject({
      status: 'forfeit',
      winner: null,
    });
  });
});

describe('leaving the draft', () => {
  it('loses the match by forfeit, the draft finished so the series exists', async () => {
    const { players, id } = await agreed();
    await startView(players.a, id);
    await startView(players.b, id);
    const left = await players.a.browser.call(startOne, 'POST', `/api/v1/starts/${id}`, {
      leave: true,
    });
    expect(left.status).toBe(200);
    const view = left.body as StartView;
    expect(view.seriesId).not.toBeNull();
    const series = await read(players.b, view.seriesId ?? '');
    expect(series).toMatchObject({ status: 'forfeit', winner: 'b' });
    expect(series.live?.endReason).toBe('left');
    // Both are free again.
    expect((await sendLive(players.a)).status).toBe(201);
  });

  const leave = (player: Player, id: string) =>
    player.browser.call(startOne, 'POST', `/api/v1/starts/${id}`, { leave: true });

  it('loses it however early: before the other has opened it, and without opening it', async () => {
    for (const opened of [true, false]) {
      const { players, id } = await agreed();
      if (opened) await startView(players.b, id);
      const view = (await leave(players.b, id)).body as StartView;
      const series = await read(players.a, view.seriesId ?? '');
      expect(series, `B opened: ${String(opened)}`).toMatchObject({
        status: 'forfeit',
        winner: 'a',
      });
      expect(series.live?.endReason).toBe('left');
    }
  });

  it('loses the match when the last pick made it just before the Leave', async () => {
    const { players, id } = await agreed();
    const done = await draftAll(players, id);
    await leave(players.a, id);
    const series = await read(players.b, done.seriesId ?? '');
    expect(series).toMatchObject({ status: 'forfeit', winner: 'b' });
    expect(series.live?.endReason).toBe('left');
  });
});

describe('the series a draft makes', () => {
  it('has both players present: both were on the draft', async () => {
    const { players, id } = await agreed();
    const done = await draftAll(players, id);
    const rows = await admin<{ side: string }[]>`
      select side from game.presence where series_id = ${done.seriesId ?? ''} order by side`;
    expect(rows.map((row) => row.side)).toStrictEqual(['a', 'b']);
  });
});
