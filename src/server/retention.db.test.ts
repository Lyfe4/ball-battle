// Retention (ADR 0103, `20261204120000_retention.sql`): pg_cron's `game.sweep_retention()` deletes a
// finished live match's check-ins after PRESENCE_KEEP_MINUTES, a start and the live link accepted
// into it after START_KEEP_HOURS, a live link not heard from for as long, and a match both players
// are gone from; never anything younger, anything of a match still open, or a match one player
// still has. It skips rows another transaction holds instead of waiting, and pokes nobody.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import type { Sql } from './db.ts';
import { PRESENCE_KEEP_MINUTES, START_KEEP_HOURS } from './retention.ts';
import { newLive } from './test/live-support.ts';
import { pokedBy } from './test/presence-support.ts';
import { newPlayer, read, type Player } from './test/series-support.ts';
import { adminSql, testDeps } from './test/support.ts';

const deps = testDeps();
const admin = adminSql();
let flagWas = false;

beforeAll(async () => {
  const [row] = await admin<{ enabled: boolean }[]>`
    select enabled from game.flags where name = 'poke'`;
  flagWas = row?.enabled ?? false;
  await admin`update game.flags set enabled = true where name = 'poke'`;
});
afterAll(async () => {
  await admin`update game.flags set enabled = ${flagWas} where name = 'poke'`;
  await deps.sql.end();
  await admin.end();
});

const minutes = (n: number) => `${String(n)} minutes`;
const hours = (n: number) => `${String(n)} hours`;

/**
 * Runs the job until it finds nothing left (pg_cron's own run may hold a row for a moment, which a
 * run skips): what it deleted in all.
 */
async function retain(): Promise<Record<string, number>> {
  const total: Record<string, number> = {};
  for (let run = 0; run < 100; run += 1) {
    const [row] = await admin<{ done: Record<string, number> }[]>`
      select game.sweep_retention() as done`;
    const done = row?.done ?? {};
    for (const [kind, count] of Object.entries(done)) total[kind] = (total[kind] ?? 0) + count;
    if (Object.values(done).every((count) => count === 0)) return total;
  }
  throw new Error('The retention job never drained');
}

/** A live match, finished `ago` (an interval) ago, both players having checked in. */
async function finishedLive(ago: string) {
  const made = await newLive(deps);
  await read(made.players.a, made.id);
  await admin`
    update game.series set status = 'finished', winner = 'a', turn = null, turn_deadline = null,
      finished_at = now() - ${ago}::interval
    where id = ${made.id}`;
  return made;
}

const checkins = async (seriesId: string) =>
  (
    await admin<{ n: number }[]>`
    select count(*)::int as n from game.presence where series_id = ${seriesId}`
  )[0]?.n;

/** A start agreed `ago` ago between two new players, made into a match, and the link accepted into it. */
async function agreedStart(ago: string, made = true) {
  const players = { a: await newPlayer(deps), b: await newPlayer(deps) };
  const series = made ? await newLive(deps) : undefined;
  const [start] = await admin<{ id: string }[]>`
    insert into game.starts (player_a, player_b, format, best_of, agreed_at, deadline_at, series_id)
    values (${players.a.userId}, ${players.b.userId}, 'reveal', 3, now() - ${ago}::interval,
      now() - ${ago}::interval + interval '1 minute', ${series?.id ?? null})
    returning id`;
  const link = await liveLink(players.a, players.b, ago, start?.id ?? null);
  return { players, start: start?.id ?? '', link, series: series?.id };
}

/** A live link from `creator` to `invitee`, its sender last heard from `ago` ago. */
async function liveLink(creator: Player, invitee: Player, ago: string, startId: string | null) {
  const [row] = await admin<{ id: string }[]>`
    insert into game.challenges (token_hash, creator, ruleset, format, best_of, request_id,
      created_at, expires_at, live, creator_seen_at, invitee, start_id)
    values (sha256(${randomUUID()}::bytea), ${creator.userId}, 26, 'reveal', 3, ${randomUUID()},
      now() - ${ago}::interval - interval '1 minute', now() - ${ago}::interval + interval '1 minute',
      true, now() - ${ago}::interval, ${invitee.userId}, ${startId})
    returning id`;
  return row?.id ?? '';
}

const exists = async (table: 'starts' | 'challenges' | 'series', id: string) =>
  (
    await admin<{ found: boolean }[]>`
    select exists (select 1 from ${admin(`game.${table}`)} where id = ${id}) as found`
  )[0]?.found;

/** A start a day old whose link's sender was heard from a minute ago (the link alone wouldn't go yet). */
async function linkHeardOfLately() {
  const players = { a: await newPlayer(deps), b: await newPlayer(deps) };
  const [start] = await admin<{ id: string }[]>`
    insert into game.starts (player_a, player_b, format, best_of, agreed_at, deadline_at)
    values (${players.a.userId}, ${players.b.userId}, 'reveal', 3,
      now() - ${hours(START_KEEP_HOURS + 1)}::interval,
      now() - ${hours(START_KEEP_HOURS + 1)}::interval + interval '1 minute')
    returning id`;
  return { players, link: await liveLink(players.a, players.b, minutes(1), start?.id ?? null) };
}

const forget = (player: Player) => admin`delete from auth.users where id = ${player.userId}`;

describe('the retention job', () => {
  it('keeps its ages equal to the constants the privacy policy is read against', async () => {
    const [row] = await admin<{ presence: number; start: number }[]>`
      select extract(epoch from game.presence_keep())::float8 / 60 as presence,
        extract(epoch from game.start_keep())::float8 / 3600 as start`;
    expect(row).toStrictEqual({ presence: PRESENCE_KEEP_MINUTES, start: START_KEEP_HOURS });
  });

  it('runs every minute, and the run log is trimmed every 10 minutes', async () => {
    const jobs = await admin<{ jobname: string; schedule: string; command: string }[]>`
      select jobname, schedule, command from cron.job
      where jobname in ('retention', 'friend-status-log') order by jobname`;
    expect(jobs.map((job) => ({ ...job }))).toStrictEqual([
      {
        jobname: 'friend-status-log',
        schedule: '*/10 * * * *',
        command: "delete from cron.job_run_details where end_time < now() - interval '10 minutes'",
      },
      { jobname: 'retention', schedule: '* * * * *', command: 'select game.sweep_retention()' },
    ]);
  });

  it("deletes a finished live match's check-ins once it has been over for the keep, not before", async () => {
    const old = await finishedLive(minutes(PRESENCE_KEEP_MINUTES + 1));
    const recent = await finishedLive(minutes(PRESENCE_KEEP_MINUTES - 1));
    const open = await newLive(deps);
    await read(open.players.a, open.id);
    await admin`update game.presence set seen_at = now() - interval '1 day' where series_id = ${open.id}`;
    expect([
      await checkins(old.id),
      await checkins(recent.id),
      await checkins(open.id),
    ]).toStrictEqual([2, 2, 2]);
    await retain();
    expect([
      await checkins(old.id),
      await checkins(recent.id),
      await checkins(open.id),
    ]).toStrictEqual([0, 2, 2]);
    // The match itself, its rounds and picks stay: it is both players' history.
    expect(await exists('series', old.id)).toBe(true);
  });

  it('deletes a start a day after the agreement, with the link accepted into it, and nothing younger', async () => {
    const old = await agreedStart(hours(START_KEEP_HOURS + 1));
    const never = await agreedStart(hours(START_KEEP_HOURS + 1), false);
    const young = await agreedStart(hours(START_KEEP_HOURS - 1));
    await retain();
    expect([await exists('starts', old.start), await exists('challenges', old.link)]).toStrictEqual(
      [false, false],
    );
    expect(await exists('starts', never.start)).toBe(false);
    expect([
      await exists('starts', young.start),
      await exists('challenges', young.link),
    ]).toStrictEqual([true, true]);
    // The match it made stays.
    expect(await exists('series', old.series ?? '')).toBe(true);
  });

  it('never turns a link back into an open lobby: a link whose start goes is deleted, not reopened', async () => {
    const { link } = await linkHeardOfLately();
    await retain();
    expect(await exists('challenges', link)).toBe(false);
  });

  it('deletes a live link whose sender was last heard from a day ago, and keeps a link by turns', async () => {
    const [a, b] = [await newPlayer(deps), await newPlayer(deps)];
    const stale = await liveLink(a, b, hours(START_KEEP_HOURS + 1), null);
    const waiting = await liveLink(a, b, minutes(1), null);
    const [byTurns] = await admin<{ id: string }[]>`
      insert into game.challenges (token_hash, creator, ruleset, format, best_of, lineup,
        request_id, created_at, expires_at)
      values (sha256(${randomUUID()}::bytea), ${a.userId}, 26, 'reveal', 3,
        '{archer,thorns,vampire}', ${randomUUID()}, now() - interval '3 days',
        now() + interval '4 days')
      returning id`;
    await retain();
    expect([
      await exists('challenges', stale),
      await exists('challenges', waiting),
      await exists('challenges', byTurns?.id ?? ''),
    ]).toStrictEqual([false, true, true]);
  });

  it('deletes a match both players are gone from, with its parts, and keeps one a player still has', async () => {
    const both = await finishedLive(minutes(1));
    const one = await finishedLive(minutes(1));
    await forget(both.players.a);
    await forget(both.players.b);
    await forget(one.players.a);
    await retain();
    expect([await exists('series', both.id), await exists('series', one.id)]).toStrictEqual([
      false,
      true,
    ]);
    const [left] = await admin<{ rows: number }[]>`
      select (select count(*) from game.rounds where series_id = ${both.id})
        + (select count(*) from game.series_seeds where series_id = ${both.id})
        + (select count(*) from game.picks where series_id = ${both.id})
        + (select count(*) from game.presence where series_id = ${both.id}) as rows`;
    expect(Number(left?.rows)).toBe(0);
  });

  it('skips a row another transaction holds instead of waiting on it, and takes it next run', async () => {
    const held = await finishedLive(minutes(PRESENCE_KEEP_MINUTES + 1));
    const other = adminSql();
    try {
      let release: () => void = () => undefined;
      const released = new Promise<void>((resolve) => {
        release = resolve;
      });
      let locked: () => void = () => undefined;
      const holding = new Promise<void>((resolve) => {
        locked = resolve;
      });
      const holder = other.begin(async (db: Sql) => {
        await db`select 1 from game.presence where series_id = ${held.id} for update`;
        locked();
        await released;
      });
      await holding;
      const started = Date.now();
      await admin`select game.sweep_retention()`;
      expect(Date.now() - started).toBeLessThan(1_500);
      expect(await checkins(held.id)).toBe(2);
      release();
      await holder;
      await retain();
      expect(await checkins(held.id)).toBe(0);
    } finally {
      await other.end();
    }
  });

  it('pokes nobody', async () => {
    const old = await finishedLive(minutes(PRESENCE_KEEP_MINUTES + 1));
    const start = await agreedStart(hours(START_KEEP_HOURS + 1));
    const lately = await linkHeardOfLately();
    const players = [old.players.a, old.players.b, start.players.a, start.players.b];
    players.push(lately.players.a, lately.players.b);
    expect(await pokedBy(admin, players, retain)).toStrictEqual(players.map(() => []));
  });
});
