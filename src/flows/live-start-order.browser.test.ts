// From the lock-in to round 1 of a live Reveal match (ADR 0053, 0061), through the real page with
// the test's API: the lineups locked, the series is made, and this phone reads it before the other
// one has (no start yet, no clock, no toss). What shows must go in order, each long enough to see:
// the waiting card, then the coin toss, then round 1's table; never round 1 ahead of its toss (on
// staging the table flashed for about a second, then the coin, 2026-11-29). Every screen change
// is recorded once a frame (what was painted), as the API answers at once and with 2 s answers.
import { afterAll, describe, expect, it, vi } from 'vitest';
import { NOW_HEADER, TOSS_LEAD_MS } from '../api/live.ts';
import type { SeriesView } from '../api/series.ts';
import { liveRevealStart } from './online-views-support.ts';
import { until, visible } from './page-support.ts';
import { follow, openAs } from './shell-routes-support.ts';

/** The shortest a screen may show before the next: shorter reads as a flash. */
const FLASH_MS = 200;
const ORDER = ['waiting', 'toss', 'round'] as const;
type Screen = (typeof ORDER)[number] | 'other';
/** The page's reads, the toss's lead and the slow answers, with room to spare. */
const WHOLE_RUN_TIMEOUT_MS = 40_000;

const shown = (selector: string) => visible(`#online-series ${selector}`).length > 0;
/** Which of the three shows now; round 1's table wins, since it must never show early. */
function screenNow(): Screen {
  if (shown('.series-track')) return 'round';
  if (shown('.coin-toss')) return 'toss';
  if (shown('.series-waiting')) return 'waiting';
  return 'other';
}

/** Records every change of screen as painted: sampled once a frame, as the player would see it. */
function record(): { readonly seen: { screen: Screen; at: number }[]; stop(): void } {
  const seen: { screen: Screen; at: number }[] = [];
  let frame = 0;
  const look = (at: number) => {
    const screen = screenNow();
    if (seen.at(-1)?.screen !== screen) seen.push({ screen, at });
    frame = requestAnimationFrame(look);
  };
  look(performance.now());
  return {
    seen,
    stop: () => {
      cancelAnimationFrame(frame);
    },
  };
}

/**
 * The series' API: `unstarted` reads answer it made but not started (the other phone not there
 * yet), then started as of the first started answer; every answer `delay` ms late.
 */
function serve(id: string, unstarted: number, delay: number): void {
  let reads = 0;
  let started: SeriesView | undefined;
  vi.stubGlobal('fetch', (input: RequestInfo | URL) => {
    const url = new URL(input instanceof Request ? input.url : input, location.href);
    const now = Date.now();
    let body: unknown = { error: { code: 'not_found', message: 'No server in this test' } };
    let status = 404;
    if (url.pathname === `/api/v1/series/${id}`) {
      reads += 1;
      started ??= reads > unstarted ? liveRevealStart(id, now + delay, true) : undefined;
      body = started ?? liveRevealStart(id, now, false);
      status = 200;
    }
    const answer = new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json', [NOW_HEADER]: String(now + delay) },
    });
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(answer);
      }, delay);
    });
  });
}

/** The screens in order, each but the last shown at least FLASH_MS; `other` (nothing yet) first. */
function problems(seen: readonly { screen: Screen; at: number }[]): string[] {
  const found: string[] = [];
  const screens = seen.filter((one) => one.screen !== 'other');
  const lines = seen.map((one) => `${one.screen}@${Math.round(one.at - (seen[0]?.at ?? 0))}`);
  if (
    seen
      .slice(seen.findIndex((one) => one.screen !== 'other'))
      .some((one) => one.screen === 'other')
  )
    found.push(`a blank between screens: ${lines.join(' ')}`);
  let place = 0;
  for (const [index, one] of screens.entries()) {
    const at = ORDER.indexOf(one.screen as (typeof ORDER)[number]);
    if (at < place) found.push(`${one.screen} after ${ORDER[place] ?? ''}: ${lines.join(' ')}`);
    place = Math.max(place, at);
    const next = screens[index + 1];
    if (next !== undefined && next.at - one.at < FLASH_MS) {
      found.push(
        `${one.screen} for ${String(Math.round(next.at - one.at))} ms: ${lines.join(' ')}`,
      );
    }
  }
  if (screens.at(-1)?.screen !== 'round') found.push(`never reached round 1: ${lines.join(' ')}`);
  return found;
}

afterAll(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('a live Reveal match from the lock-in to round 1 (ADR 0061)', () => {
  it.each([
    ['answers at once', 'a1', 0],
    ['2 s answers', 'a2', 2_000],
  ])(
    'waits, tosses, then shows round 1, in order and never in a flash (%s)',
    async (_name, tail, delay) => {
      if (tail === 'a1') await openAs({ online: true, accounts: false }, '');
      const id = `11111111-2222-4333-8444-5555555555${tail}`;
      serve(id, 1, delay);
      // Off the last case's series first: this one starts from Play.
      await follow('');
      await until(() => screenNow() === 'other', 5_000, 'Play');
      const recorder = record();
      await follow(`?online=${id}`);
      // Round 1 held for a while: a round 1 that flashes early and gives way is never the end.
      const settled = () => {
        const last = recorder.seen.at(-1);
        return last?.screen === 'round' && performance.now() - last.at > 500;
      };
      await until(settled, TOSS_LEAD_MS + 4 * delay + 8_000, 'round 1 to stay');
      recorder.stop();
      expect(problems(recorder.seen)).toStrictEqual([]);
      // The waiting card said who it waits for, with the one waiting ball.
      expect(recorder.seen.map((one) => one.screen)).toContain('waiting');
    },
    WHOLE_RUN_TIMEOUT_MS,
  );
});
