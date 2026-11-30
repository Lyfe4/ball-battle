// The live draft's end (ADR 0095 phase 2), against the local database: at both sizes (4 balls a
// side for a Best of 3, 6 for a Best of 5) and with either player making the last pick, every
// answer the draft gives reads on the page (`decodeStartView`, the page's own decoder), and the
// series the last pick makes starts round 1 on its first read; the same when the clock takes the
// last pick. (2026-11-30: a Best of 5 draft's last answer carried each side's 6 balls as the
// player's lineup so far, which the page refuses past 5, so the draft froze at its last pick.)
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Accepted } from '../../api/challenges.ts';
import { DRAFT_PICK_MS, decodeStartView, type StartView } from '../../api/start.ts';
import type { BestOf, Side } from '../../sim/index.ts';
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

const deps = testDeps();
const admin = adminSql();
beforeAll(async () => {
  await admin`delete from game.rate_limits`;
});
afterAll(async () => {
  await deps.sql.end();
  await admin.end();
});

interface Agreed {
  readonly players: Readonly<Record<Side, Player>>;
  readonly id: string;
  readonly first: Side;
}

/** A live challenge of `bestOf` accepted: its drafted start, and who drafts first (the toss). */
async function agreed(bestOf: BestOf): Promise<Agreed> {
  const players = { a: await newPlayer(deps), b: await newPlayer(deps) };
  const link = await sendLive(players.a, 'reveal', crypto.randomUUID(), bestOf);
  const { startId } = (await acceptLink(players.b, tokenOf(link))).body as Accepted;
  if (startId === null) throw new Error('No start');
  const view = await startView(players.a, startId);
  return { players, id: startId, first: view.drafted?.first ?? 'a' };
}

/**
 * Drafted starts of `bestOf` until one where `last` makes the last pick. The snake gives the last
 * pick to whoever drafts first (an even size), and the toss decides that: a few tries at most.
 */
async function lastPickBy(bestOf: BestOf, last: Side): Promise<Agreed> {
  for (let tries = 0; tries < 30; tries += 1) {
    const start = await agreed(bestOf);
    const order = await orderOf(await startView(start.players.a, start.id));
    if (order.at(-1) === last) return start;
  }
  throw new Error(`The toss never gave ${last} the last pick`);
}

/** `body` as the page reads it: decoded, or the test fails saying where. */
function onPage(body: unknown, where: string): StartView {
  const view = decodeStartView(body);
  if (view === undefined) throw new Error(`${where} doesn't read on the page`);
  return view;
}

/** The made series' round 1 has started for both, read as each player's page reads it. */
async function intoRound1(start: Agreed, seriesId: string | null): Promise<void> {
  expect(seriesId).not.toBeNull();
  for (const side of ['a', 'b'] as const) {
    const seen = onPage(await startView(start.players[side], start.id), `${side}'s read after`);
    expect(seen.seriesId).toBe(seriesId);
  }
  const series = await read(start.players.a, seriesId ?? '');
  expect(series).toMatchObject({ status: 'open' });
  expect(series.live?.startedAt).not.toBeNull();
  expect(series.live?.endReason ?? null).toBeNull();
}

const CASES = [3, 5].flatMap((bestOf) =>
  (['a', 'b'] as const).map((last) => ({ bestOf: bestOf as BestOf, last })),
);

describe.each(CASES)('a Best of $bestOf draft, $last picking last', ({ bestOf, last }) => {
  const size = bestOf === 3 ? 4 : 6;

  it('reads on the page after every pick, and its last pick starts round 1', async () => {
    const start = await lastPickBy(bestOf, last);
    let index = 0;
    const done = await draftAll(start.players, start.id, undefined, {
      answered: (body) => {
        onPage(body, `pick ${String(index)}'s answer`);
        index += 1;
      },
    });
    expect(index).toBe(2 * size);
    expect(onPage(done, 'the last answer').drafted?.picks).toHaveLength(2 * size);
    await intoRound1(start, done.seriesId);
  });

  it('starts round 1 when the clock takes the last pick', async () => {
    const start = await lastPickBy(bestOf, last);
    await draftAll(start.players, start.id, undefined, { left: 1 });
    await travelDraft(admin, start.id, DRAFT_PICK_MS + 1);
    // The one whose pick ran out reads first: the clock takes it and the series is made.
    const made = onPage(
      await startView(start.players[last], start.id),
      'the read after time ran out',
    );
    expect(made.drafted?.auto).toContain(2 * size - 1);
    expect(made.missed).toStrictEqual([]);
    await intoRound1(start, made.seriesId);
  });
});

describe('two picks in a row', () => {
  it('gives the second its own full time, however late the first was made', async () => {
    const start = await agreed(5);
    // Pick 0 is the first drafter's; picks 1 and 2 the other's, in a row (the snake).
    await draftAll(start.players, start.id, undefined, { left: 11 });
    const second = start.first === 'a' ? 'b' : 'a';
    const before = await startView(start.players[second], start.id);
    // The first of the two made with a second to spare.
    await travelDraft(admin, start.id, DRAFT_PICK_MS - 1_000);
    const one = await pickIn(start.players[second], start.id, await firstFree(before), 1);
    const after = onPage(one.body, 'the first of two');
    expect(after.drafted?.picks).toHaveLength(2);
    expect(after.drafted?.auto).toStrictEqual([]);
    const left = (after.drafted?.pickBy ?? 0) - after.now;
    expect(left).toBeGreaterThan(DRAFT_PICK_MS - 2_000);
    expect(left).toBeLessThanOrEqual(DRAFT_PICK_MS);
  });
});
