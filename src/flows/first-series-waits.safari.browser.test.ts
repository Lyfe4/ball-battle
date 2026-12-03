// Home while the first series waits for `/me` (ADR 0102), at 390 x 664, the slow walk's rules
// (slow-walk-flow.ts) on a page of its own, since it needs a page that has never decided: a device
// with the player hint and none of its own keys (Safari wiped them, or a second browser) never
// offers the guided first series to a player who has played. Play waits in its place, its skeleton
// up from 150 ms, never pressable; once `/me` says the player is past it, the whole tab shows, with
// what they have seen learnt, and nothing moved but Play's own place.
import { describe, expect, it } from 'vitest';
import { FIRST_SERIES_STORAGE_KEY } from '../app/first-series.ts';
import { HINTS_SEEN_STORAGE_KEY } from '../app/tips.ts';
import { frames, until, visible } from './page-support.ts';
import { onScreen, openAs } from './shell-routes-support.ts';

/** Past the skeleton's 150 ms, long before any answer: the slow walk's look. */
const SHOWN_BY = 300;

const waiting = () =>
  document.querySelector('#home:not([hidden]) .home-play-row[data-waiting]:not([hidden])') !== null;

describe('home while the first series waits for /me', () => {
  it('waits in Play’s place, then shows the whole tab the account knows', async () => {
    localStorage.clear();
    // The player hint (`__Host-bb_player`, HttpOnly's readable partner): this device may have a
    // player online. Set on the page's own view of its cookies, as every engine allows.
    Object.defineProperty(document, 'cookie', {
      configurable: true,
      get: () => '__Host-bb_player=1',
      set: () => undefined,
    });
    let answer: (body: unknown) => void = () => undefined;
    const me = new Promise((resolve) => {
      answer = resolve;
    });
    await openAs({ online: true, accounts: true }, '', {
      '/api/v1/me': me,
      '/api/v1/me/match': { match: null },
      '/api/v1/me/inbox': { friends: [], requests: 0, invites: [], turns: [] },
    });
    await onScreen('home');
    await new Promise((resolve) => setTimeout(resolve, SHOWN_BY));
    await frames(2);
    expect(waiting(), 'Play waits for /me').toBe(true);
    // Its skeleton over Play's place, which no tap or focus reaches (play-waiting.ts).
    expect(document.querySelector<HTMLElement>('.home-play-row')?.inert).toBe(true);
    expect(document.querySelector('.home-play-row')?.hasAttribute('data-unseen')).toBe(false);
    // Nothing decided while it waits: no guided series begun, no key written.
    expect(localStorage.getItem(FIRST_SERIES_STORAGE_KEY)).toBeNull();

    answer({
      name: 'robin_b',
      account: true,
      username: 'robin_b',
      progress: { generation: 0, facts: ['first:done', 'hint:archer'] },
    });
    await until(() => !waiting(), 5_000, 'Play once /me answered', false);
    expect(localStorage.getItem(FIRST_SERIES_STORAGE_KEY)).toBe('done');
    expect(localStorage.getItem(HINTS_SEEN_STORAGE_KEY)).toBe('archer');
    // The whole tab: the box over Play, Free play, no first visit's skip.
    expect(visible('.play-box')).toHaveLength(1);
    expect(document.querySelector<HTMLElement>('.home-play-row')?.inert).toBe(false);
    Reflect.deleteProperty(document, 'cookie');
  });
});
