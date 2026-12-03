import { describe, expect, it } from 'vitest';
import type { DeviceTally, ProgressResponse, ProgressWrite } from '../api/progress.ts';
import type { ApiResult } from './api.ts';
import { createBotPicks } from './bot-picks.ts';
import { normalFacts } from './holder-facts.ts';
import type { FactHolder } from './progress-facts.ts';
import {
  createProgressSync,
  MOST_FACTS_LEAVING,
  PROGRESS_SYNC_STORAGE_KEY,
  type SyncStorage,
} from './progress-sync.ts';
import type { RoundRecord } from '../sim/series.ts';

function memory() {
  const store = new Map<string, string>();
  const storage = () => ({
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  });
  return { storage: storage satisfies SyncStorage, store };
}

/** One holder for every kind of fact: what the tips and the first series hold together. */
function holder(initial: string[] = []): FactHolder & { set: Set<string> } {
  const set = new Set(initial);
  return {
    set,
    facts: () => [...set],
    absorb(facts) {
      for (const fact of facts) set.add(fact);
    },
    forget() {
      set.clear();
    },
  };
}

/** The server's rules (ADR 0102) in miniature: a union under the generation, tallies at their highest. */
function server() {
  let generation = 0;
  let facts = new Set<string>();
  const tallies = new Map<string, DeviceTally>();
  const writes: ProgressWrite[] = [];
  /** `offline`: nothing reaches it; `lost`: it writes, and the answer never comes back. */
  let failing: 'no' | 'offline' | 'lost' = 'no';
  const reply = (body: ProgressResponse): ApiResult<ProgressResponse | undefined> => ({
    ok: true,
    status: 200,
    body,
    etag: null,
    clock: undefined,
  });
  return {
    writes,
    fail(next: 'no' | 'offline' | 'lost') {
      failing = next;
    },
    resetElsewhere() {
      generation += 1;
      facts = new Set();
    },
    me: () => ({ generation, facts: normalFacts(facts) }),
    picks: () =>
      [...tallies.values()].reduce(
        (sum, tally) => ({
          rounds: sum.rounds + tally.rounds,
          favoured: sum.favoured + tally.favoured,
        }),
        { rounds: 0, favoured: 0 },
      ),
    send(body: ProgressWrite): Promise<ApiResult<ProgressResponse | undefined>> {
      writes.push(body);
      if (failing === 'offline') return Promise.resolve({ ok: false, kind: 'offline' });
      let outcome: 'ok' | 'unknown' | undefined;
      if (body.generation === generation) {
        if (body.reset === true) {
          generation += 1;
          facts = new Set();
        } else for (const fact of body.facts) facts.add(fact);
        if (body.tally !== undefined) {
          const held = tallies.get(body.tally.device);
          if (held === undefined && !body.tally.first) outcome = 'unknown';
          else {
            if (body.tally.series > (held?.series ?? 0)) tallies.set(body.tally.device, body.tally);
            outcome = 'ok';
          }
        }
      }
      if (failing === 'lost') return Promise.resolve({ ok: false, kind: 'timeout' });
      return Promise.resolve(
        reply({
          generation,
          facts: normalFacts(facts),
          ...(outcome === undefined ? {} : { tally: outcome }),
        }),
      );
    },
  };
}

const round = { round: 0, a: 'archer', b: 'balloon' } as unknown as RoundRecord;
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function device(api: ReturnType<typeof server>, facts: string[] = []) {
  const { storage, store } = memory();
  const held = holder(facts);
  const bot = createBotPicks(storage);
  const sync = createProgressSync({
    holders: [held],
    bot,
    storage,
    send: (body) => api.send(body),
  });
  return { sync, held, bot, store };
}

describe('the progress sync (ADR 0102)', () => {
  it('learns the profile’s facts and sends only what the profile lacks', async () => {
    const api = server();
    await api.send({ generation: 0, facts: ['hint:venom'] });
    api.writes.length = 0;
    const phone = device(api, ['hint:archer', 'first:graduated']);
    phone.sync.heard(api.me());
    await settle();
    expect(normalFacts(phone.held.set)).toStrictEqual([
      'first:graduated',
      'hint:archer',
      'hint:venom',
    ]);
    expect(api.writes).toStrictEqual([
      { generation: 0, facts: ['first:graduated', 'hint:archer'] },
    ]);
    // Nothing new since: a moment writes nothing.
    await phone.sync.write();
    expect(api.writes).toHaveLength(1);
    expect(JSON.parse(phone.store.get(PROGRESS_SYNC_STORAGE_KEY) ?? '')).toStrictEqual({
      generation: 0,
    });
  });

  it('writes nothing before /me has said, and nothing for an older server', async () => {
    const api = server();
    const phone = device(api, ['hint:archer']);
    await phone.sync.write();
    phone.sync.heard(undefined);
    await phone.sync.write();
    expect(api.writes).toStrictEqual([]);
  });

  it('drops its facts for the account’s when the account was reset on another device', async () => {
    const api = server();
    const phone = device(api, ['hint:archer']);
    phone.sync.heard(api.me());
    await settle();
    api.resetElsewhere();
    await api.send({ generation: 1, facts: ['hint:venom'] });
    phone.held.set.add('hint:balloon');
    // The next /me: a newer generation than the phone knew.
    phone.sync.heard(api.me());
    await settle();
    expect(normalFacts(phone.held.set)).toStrictEqual(['hint:venom']);
  });

  it('takes the account’s set when its write lands under a newer generation (refused)', async () => {
    const api = server();
    const phone = device(api, ['hint:archer']);
    phone.sync.heard(api.me());
    await settle();
    api.resetElsewhere();
    phone.held.set.add('hint:balloon');
    await phone.sync.write();
    expect(normalFacts(phone.held.set)).toStrictEqual([]);
    expect(api.me()).toStrictEqual({ generation: 1, facts: [] });
  });

  it('counts a double send, a retry and two devices once each', async () => {
    const api = server();
    const phone = device(api);
    const laptop = device(api);
    phone.sync.heard(api.me());
    laptop.sync.heard(api.me());
    await settle();
    phone.bot.count(1, [round, round], 'a', () => 'a');
    // The write lands but its answer is lost: the next moment sends the same totals again.
    api.fail('lost');
    await phone.sync.write();
    api.fail('no');
    await phone.sync.write();
    expect(api.writes.filter((write) => write.tally !== undefined)).toHaveLength(2);
    laptop.bot.count(1, [round], 'a', () => 'b');
    await laptop.sync.write();
    expect(api.picks()).toStrictEqual({ rounds: 3, favoured: 2 });
    // Acknowledged: nothing more to send.
    const writes = api.writes.length;
    await phone.sync.write();
    expect(api.writes).toHaveLength(writes);
  });

  it('changes nothing on a failed write, and sends the difference at the next moment', async () => {
    const api = server();
    const phone = device(api);
    phone.sync.heard(api.me());
    await settle();
    phone.held.set.add('hint:archer');
    api.fail('offline');
    await phone.sync.write();
    expect(api.me().facts).toStrictEqual([]);
    api.fail('no');
    await phone.sync.write();
    expect(api.me().facts).toStrictEqual(['hint:archer']);
  });

  it('sends a long-lived device’s facts in several writes, and fewer as the page closes', async () => {
    const api = server();
    const many = Array.from({ length: 1000 }, (_, index) => `hint:b${String(index)}`);
    const phone = device(api, many);
    phone.sync.heard(api.me());
    await settle();
    await settle();
    expect(api.writes.map((write) => write.facts.length)).toStrictEqual([850, 150]);
    expect(api.me().facts).toHaveLength(1000);
    const tablet = device(server(), many);
    const writes: number[] = [];
    const sync = createProgressSync({
      holders: [tablet.held],
      bot: tablet.bot,
      storage: memory().storage,
      send: (body, leaving) => {
        writes.push(leaving ? -body.facts.length : body.facts.length);
        return Promise.resolve({ ok: false, kind: 'offline' });
      },
    });
    sync.heard({ generation: 0, facts: many });
    tablet.held.set.add('hint:new');
    for (let index = 0; index < 400; index += 1) tablet.held.set.add(`hint:n${String(index)}`);
    await sync.write(true);
    expect(writes).toStrictEqual([-MOST_FACTS_LEAVING]);
  });

  it('writes one at a time', async () => {
    const api = server();
    const phone = device(api, ['hint:archer']);
    phone.sync.heard(api.me());
    // The write after /me is under way: a moment meanwhile adds no second request.
    await phone.sync.write();
    await settle();
    expect(api.writes).toHaveLength(1);
  });

  it('resets the account and drops the device’s facts with it', async () => {
    const api = server();
    const phone = device(api, ['hint:archer']);
    phone.sync.heard(api.me());
    await settle();
    expect(await phone.sync.reset()).toBe(true);
    expect([api.me(), normalFacts(phone.held.set)]).toStrictEqual([
      { generation: 1, facts: [] },
      [],
    ]);
  });
});
