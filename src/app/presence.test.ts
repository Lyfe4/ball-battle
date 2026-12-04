// A page's presence (ADR 0099, addendum of 2026-12-02): a visible signed-in page is heard from at
// least every PRESENCE_PING_MS, pinging only when no request of its own counted; a hidden page
// runs nothing and says so once; a page closing says so; one lost ping never reads as offline.
import { describe, expect, it } from 'vitest';
import {
  HIDDEN_GRACE_MS,
  LEAVE_GRACE_MS,
  ONLINE_MS,
  PRESENCE_PING_MS,
  REACHABLE_MS,
  SEEN_WRITE_MS,
} from '../api/friends.ts';
import { INBOX_SAFETY_MS } from './inbox-poll.ts';
import {
  awayRequest,
  friendOnline,
  COUNTED_GAP_MS,
  SHOWN_WAIT_MS,
  watchPresence,
  type AwayWhy,
} from './presence.ts';

/** The sweep that tells friends runs this often (pg_cron, ADR 0099). */
const SWEEP_MS = 10_000;

/**
 * A page on a fake clock, and a model of the server's seen mark: written by a request that lands
 * past SEEN_WRITE_MS from the last write, and moved back by an away.
 */
function page({ signedIn = true, latency = 300, lose = (n: number): boolean => n < 0 } = {}) {
  let clock = 0;
  let hidden = false;
  let account = signedIn;
  const timers = new Map<number, { at: number; run: () => void }>();
  let nextId = 1;
  const pings: number[] = [];
  const aways: AwayWhy[] = [];
  let mark = 0;
  let worstAge = 0;
  const pageTarget = new EventTarget();
  const doc = new EventTarget();
  const land = (at: number) => {
    if (at - mark > SEEN_WRITE_MS) mark = at;
  };
  const presence = watchPresence({
    signedIn: () => account,
    hidden: () => hidden,
    page: pageTarget,
    doc,
    ping: () => {
      pings.push(clock);
      const n = pings.length;
      return new Promise((resolve) => {
        const answered = clock + latency;
        timers.set(nextId++, {
          at: answered,
          run: () => {
            if (lose(n)) {
              resolve(false);
              return;
            }
            land(answered - latency / 2);
            presence.heard();
            resolve(true);
          },
        });
      });
    },
    away: (why) => {
      aways.push(why);
    },
    setTimer: (run, ms) => {
      timers.set(nextId, { at: clock + Math.max(0, ms), run });
      return nextId++;
    },
    clearTimer: (id) => timers.delete(id),
    now: () => clock,
  });
  /** Runs the clock forward `ms`, firing timers in order. */
  const advance = async (ms: number) => {
    const end = clock + ms;
    for (;;) {
      const next = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0];
      if (next === undefined || next[1].at > end) break;
      timers.delete(next[0]);
      clock = next[1].at;
      if (!hidden && account) worstAge = Math.max(worstAge, clock - mark);
      next[1].run();
      await Promise.resolve();
      await Promise.resolve();
    }
    clock = end;
    if (!hidden && account) worstAge = Math.max(worstAge, clock - mark);
  };
  /** Another request of the page's, answered now. */
  const request = () => {
    land(clock - latency / 2);
    presence.heard();
  };
  return {
    presence,
    pings,
    aways,
    advance,
    request,
    timers: () => timers.size,
    worstAge: () => worstAge,
    hide: () => {
      hidden = true;
      doc.dispatchEvent(new Event('visibilitychange'));
    },
    show: () => {
      hidden = false;
      doc.dispatchEvent(new Event('visibilitychange'));
    },
    close: () => pageTarget.dispatchEvent(new Event('pagehide')),
    signOut: () => {
      account = false;
      presence.update();
    },
    /** Signed in; `read`: the inbox's first read answers at once, as it does on a real page. */
    start: (read = true) => {
      presence.update();
      if (read) {
        land(clock);
        presence.heard();
      }
    },
  };
}

describe('presence', () => {
  it('fits its windows: one lost ping is never offline, two are about a minute', () => {
    // A ping is due PRESENCE_PING_MS after the last write; one lost, the next goes as long after it.
    expect(2 * PRESENCE_PING_MS + 10_000).toBeLessThanOrEqual(ONLINE_MS);
    expect(3 * PRESENCE_PING_MS).toBeGreaterThan(ONLINE_MS);
    // An answer counts only once the server surely wrote; a request can still count before a ping.
    expect(COUNTED_GAP_MS).toBeGreaterThan(SEEN_WRITE_MS);
    expect(COUNTED_GAP_MS).toBeLessThan(PRESENCE_PING_MS);
    // Shown again, the catch-up read always writes: the hidden away leaves the mark that old.
    expect(ONLINE_MS - HIDDEN_GRACE_MS).toBeGreaterThanOrEqual(SEEN_WRITE_MS);
    // Another visible page of the player's pings within the hidden grace, so it needs no poke.
    expect(HIDDEN_GRACE_MS).toBeGreaterThan(PRESENCE_PING_MS + 5_000);
    // A closed page is offline to friends within about 20 s: the grace, then the next sweep.
    expect(LEAVE_GRACE_MS + SWEEP_MS).toBeLessThanOrEqual(20_000);
  });

  it('pings every PRESENCE_PING_MS on a page that asks for nothing else', async () => {
    const tab = page();
    tab.start(false);
    await tab.advance(PRESENCE_PING_MS * 4 + 1_000);
    expect(tab.pings, 'the first after the wait for a first read').toStrictEqual([
      SHOWN_WAIT_MS,
      28_300,
      53_600,
      78_900,
    ]);
    expect(tab.worstAge()).toBeLessThan(PRESENCE_PING_MS + SHOWN_WAIT_MS + 1_000);
  });

  it('never pings while its own requests come often enough (a live match)', async () => {
    const tab = page();
    tab.start();
    for (let i = 0; i < 150; i += 1) {
      await tab.advance(2_000);
      tab.request();
    }
    expect(tab.pings).toStrictEqual([]);
    expect(tab.worstAge()).toBeLessThan(ONLINE_MS / 2);
  });

  it('keeps every visible page online through one lost ping, whatever else it asks', async () => {
    for (const every of [0, 5_000, 10_000, 20_000, 24_000, 30_000, 120_000]) {
      for (const lost of [1, 2, 3, 5]) {
        const tab = page({ latency: 2_500, lose: (n) => n === lost });
        tab.start();
        for (let t = 0; t < 300_000; t += 1_000) {
          await tab.advance(1_000);
          if (every > 0 && t % every === 0) tab.request();
        }
        expect(
          tab.worstAge(),
          `a request every ${String(every)} ms, ping ${String(lost)} lost`,
        ).toBeLessThan(ONLINE_MS);
      }
    }
  });

  it('reads as gone after two lost pings in a row', async () => {
    const tab = page({ lose: (n) => n >= 2 });
    tab.start();
    await tab.advance(100_000);
    expect(tab.worstAge()).toBeGreaterThan(ONLINE_MS);
  });

  it('runs nothing while hidden, says so once, and catches up when shown', async () => {
    const tab = page();
    tab.start();
    await tab.advance(10_000);
    tab.hide();
    expect(tab.aways).toStrictEqual(['hidden']);
    expect(tab.timers(), 'no timer while hidden').toBe(0);
    await tab.advance(600_000);
    expect(tab.pings).toStrictEqual([]);
    // Shown: the inbox's catch-up read answers within the wait, so no ping.
    tab.show();
    await tab.advance(1_000);
    tab.request();
    await tab.advance(SHOWN_WAIT_MS + 1_000);
    expect(tab.pings).toStrictEqual([]);
    // Without a read that got through, it pings after the wait.
    tab.hide();
    await tab.advance(60_000);
    tab.show();
    await tab.advance(SHOWN_WAIT_MS);
    expect(tab.pings).toHaveLength(1);
  });

  it('says a closing page has left, and nothing for a page signed out', async () => {
    const tab = page();
    tab.start();
    tab.close();
    expect(tab.aways).toStrictEqual(['left']);
    const guest = page({ signedIn: false });
    guest.start();
    guest.hide();
    guest.close();
    await guest.advance(120_000);
    expect(guest.aways).toStrictEqual([]);
    expect(guest.pings).toStrictEqual([]);
  });

  it('stops pinging when signed out', async () => {
    const tab = page();
    tab.start();
    await tab.advance(30_000);
    tab.signOut();
    await tab.advance(120_000);
    expect(tab.pings).toStrictEqual([PRESENCE_PING_MS]);
    expect(tab.timers()).toBe(0);
  });

  it('counts every answer but sign-in’s, which marks nobody seen', async () => {
    const tab = page();
    tab.start(false);
    for (let i = 0; i < 20; i += 1) {
      await tab.advance(2_000);
      tab.presence.heard('/api/v1/auth/options');
    }
    expect(tab.pings.length, 'sign-in’s answers are no ping').toBeGreaterThan(0);
    const busy = page();
    busy.start(false);
    for (let i = 0; i < 20; i += 1) {
      await busy.advance(2_000);
      busy.presence.heard('/api/v1/series/abc');
    }
    expect(busy.pings).toStrictEqual([]);
  });

  it('pings only while a friend is online to see it, and starts on the answer that says one is', async () => {
    const tab = page();
    tab.start();
    tab.presence.watched(false);
    // Its own requests (a bot series' reads, Friends) still come now and then: never a ping after.
    for (let i = 0; i < 5; i += 1) {
      await tab.advance(2 * PRESENCE_PING_MS);
      tab.request();
    }
    expect(tab.pings, 'nobody to see it').toStrictEqual([]);
    expect(tab.timers()).toBe(0);
    // A friend came online: the inbox read on their poke answered (counted), and says so.
    tab.request();
    const at = 10 * PRESENCE_PING_MS;
    tab.presence.watched(true);
    await tab.advance(PRESENCE_PING_MS + 1_000);
    expect(tab.pings).toStrictEqual([at + PRESENCE_PING_MS]);
    // The friend went: pings stop at once.
    tab.presence.watched(false);
    await tab.advance(5 * PRESENCE_PING_MS);
    expect(tab.pings).toHaveLength(1);
  });

  it('pings until the inbox has said whether a friend is online, again after each sign-in', async () => {
    const tab = page();
    tab.start(false);
    await tab.advance(SHOWN_WAIT_MS + 1);
    expect(tab.pings).toHaveLength(1);
    tab.presence.watched(false);
    await tab.advance(5 * PRESENCE_PING_MS);
    expect(tab.pings).toHaveLength(1);
    // Signed in again (another account, a switch): unknown again until its inbox answers.
    tab.presence.update();
    await tab.advance(SHOWN_WAIT_MS + 1);
    expect(tab.pings, 'a new sign-in: unknown again').toHaveLength(2);
  });

  it('still says hidden and closing with no friend online', () => {
    const tab = page();
    tab.start();
    tab.presence.watched(false);
    tab.hide();
    tab.show();
    tab.close();
    expect(tab.aways).toStrictEqual(['hidden', 'left']);
  });

  it('counts a friend online, in a match or with you as watching; offline and requests not', () => {
    expect(friendOnline([])).toBe(false);
    expect(friendOnline([{ status: 'offline' }, {}])).toBe(false);
    for (const status of ['online', 'in_a_match', 'with_you'] as const) {
      expect(friendOnline([{ status: 'offline' }, { status }])).toBe(true);
    }
  });

  it('keeps a page that doesn’t ping within the reachable window by its safety read', () => {
    // A friend coming online pokes pages heard from within REACHABLE_MS (ADR 0103).
    expect(REACHABLE_MS).toBeGreaterThanOrEqual(INBOX_SAFETY_MS + 30_000);
    expect(REACHABLE_MS).toBeGreaterThan(ONLINE_MS);
  });

  it('sends the away as a kept-alive same-origin POST, never a beacon', () => {
    expect(awayRequest('left')).toStrictEqual({
      url: '/api/v1/me/away',
      init: { method: 'POST', keepalive: true, credentials: 'same-origin' },
    });
    expect(awayRequest('hidden').url).toBe('/api/v1/me/away?why=hidden');
  });
});
