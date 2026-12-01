// A friend's status by poke (ADR 0099), through the real page: two signed-in phones against
// `netlify dev` and the local stack (pokes on there, the friend-status sweep run by pg_cron). Sam
// watches Jo. Jo leaving the page shows as Offline within its grace and one sweep; Jo opening the
// game shows as Online within seconds; a reload never shows Offline at all; and with "Who do you
// want to play?" open, Jo opening a lobby and cancelling it shows there in place, each within
// seconds: far inside the inbox's 120 s safety read, so only a poke explains it.
import { chromium, type Browser, type Locator, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LEAVE_GRACE_MS } from '../api/friends.ts';
import { befriend, signedInPhone } from './account-support.ts';
import { playAFriend, sendChallenge } from './live-support.ts';
import { watchPokes } from './realtime-support.ts';

const BASE = process.env['ONLINE_BASE_URL'] ?? 'http://localhost:8888';
/** A change pokes, and the poked read lands, within this (a read is ~100-600 ms here). */
const BY_POKE_MS = 4_000;
/** The sweep runs every 10 s; a page closing is seen after its grace and the next run. */
const SWEEP_MS = 10_000;

let browser: Browser;
const errors: string[] = [];

beforeAll(async () => {
  const options = await fetch(`${BASE}/api/v1/auth/options`).catch(() => undefined);
  if (options?.ok !== true) {
    throw new Error(
      `No accounts at ${BASE}: BALLBATTLE_ACCOUNTS=1, pnpm build:online, netlify dev`,
    );
  }
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser.close();
});

/** Jo's row on Sam's Friends tab. */
const friendRow = (page: Page, name: string): Locator =>
  page.locator('.friends .friends-row', { hasText: name });

/** Every status word `row` shows over `ms`, read every 200 ms. */
async function statusesOver(row: Locator, ms: number): Promise<Set<string>> {
  const seen = new Set<string>();
  const until = Date.now() + ms;
  while (Date.now() < until) {
    seen.add(/Online|Offline|In a match/.exec((await row.textContent()) ?? '')?.[0] ?? '');
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return seen;
}

describe('a friend’s status by poke', () => {
  it(
    'shows a friend coming online, starting a match and leaving, without a refresh',
    { timeout: 240_000 },
    async () => {
      const stem = crypto.randomUUID().slice(0, 6);
      const sam = `Sam_${stem}`;
      const jo = `Jo_${stem}`;
      const watcher = await signedInPhone(browser, BASE, sam, errors);
      const friend = await signedInPhone(browser, BASE, jo, errors);
      await befriend(BASE, watcher, friend, jo, sam);
      const socket = watchPokes(watcher);
      await watcher.goto(`${BASE}/?view=friends`);
      const row = friendRow(watcher, jo);
      await row.getByText('Online').waitFor();
      await socket.waitUp();
      // A fresh stack starts Realtime's replication with its first socket: give it a moment.
      await new Promise((resolve) => setTimeout(resolve, 1_000));

      // A reload comes back within the grace: never Offline, not for a moment.
      const reloads = statusesOver(row, LEAVE_GRACE_MS + SWEEP_MS + 2_000);
      await friend.reload();
      await friend.getByRole('heading', { name: 'Friends', exact: true }).waitFor();
      expect(await reloads).toStrictEqual(new Set(['Online']));

      // Jo leaves the game: Offline after the grace and the next sweep, no refresh.
      const left = Date.now();
      await friend.goto('about:blank');
      await row.getByText('Offline').waitFor({ timeout: LEAVE_GRACE_MS + SWEEP_MS + BY_POKE_MS });
      expect(Date.now() - left, 'not before the grace').toBeGreaterThan(LEAVE_GRACE_MS - 1_000);

      // Jo opens the game again: Online within seconds.
      const back = Date.now();
      await friend.goto(BASE);
      await row.getByText('Online').waitFor({ timeout: BY_POKE_MS });
      expect(socket.pokes.some((poke) => poke.event === 'friends' && poke.at >= back)).toBe(true);

      // Sam opens "Who do you want to play?" and leaves it open; Jo's row follows Jo.
      await watcher.goto(BASE);
      await playAFriend(watcher);
      const sheet = watcher.getByRole('dialog', { name: 'Who do you want to play?' });
      const whoRow = sheet.locator('.who-row', { hasText: jo });
      await whoRow.getByText('Online').waitFor();
      // Jo opens a lobby for anyone with the link: Jo is in a match.
      await playAFriend(friend);
      await friend
        .getByRole('dialog', { name: 'Who do you want to play?' })
        .locator('.who-row', { hasText: 'Send a link instead' })
        .click();
      await sendChallenge(friend);
      await whoRow.getByText('In a match').waitFor({ timeout: BY_POKE_MS });
      await friend.getByRole('button', { name: 'Cancel challenge' }).click();
      await whoRow.getByText('Online').waitFor({ timeout: BY_POKE_MS });
      await expect(sheet.isVisible()).resolves.toBe(true);

      expect(errors).toStrictEqual([]);
      for (const page of [watcher, friend]) await page.context().close();
    },
  );
});
