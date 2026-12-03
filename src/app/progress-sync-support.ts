// The progress sync's tests' fakes (progress-sync.ts, ADR 0102): the server's rules in miniature, a
// holder for every kind of fact, and a page on a device. Test-only (a `-support.ts` file).
import type { DeviceTally, ProgressResponse, ProgressWrite } from '../api/progress.ts';
import type { ApiResult } from './api.ts';
import { createBotPicks } from './bot-picks.ts';
import { normalFacts } from './holder-facts.ts';
import type { FactHolder } from './progress-facts.ts';
import { createProgressSync, type SyncStorage } from './progress-sync.ts';
import type { RoundRecord } from '../sim/series.ts';

export function memory() {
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
export function holder(initial: string[] = []): FactHolder & { set: Set<string> } {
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
export function server() {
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

export const round = { round: 0, a: 'archer', b: 'balloon' } as unknown as RoundRecord;
export const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A page on a device: `on` is its storage, so a second page of the same device shares it. */
export function device(api: ReturnType<typeof server>, facts: string[] = [], on = memory()) {
  const { storage, store } = on;
  const held = holder(facts);
  const bot = createBotPicks(storage);
  const sync = createProgressSync({
    holders: [held],
    bot,
    storage,
    send: (body) => api.send(body),
  });
  return { sync, held, bot, store, on };
}
