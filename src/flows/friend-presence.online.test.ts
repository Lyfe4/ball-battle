// Presence by ping (ADR 0099, addendum of 2026-12-02), through the real page: two signed-in phones
// against `netlify dev` and the local stack. Sam watches Jo on the Friends tab. Jo's tab closing
// shows as Offline within about 20 s; Jo's page hidden past the grace shows as Offline, and shown
// again as Online within seconds; Jo's page losing one ping, or reloading again and again, never
// shows as Offline at all. And (ADR 0103) a page with no friend online sends no ping, yet a friend
// coming online sees it Online, and it them, within seconds.
import { chromium, type Browser, type BrowserContext, type Locator, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HIDDEN_GRACE_MS, LEAVE_GRACE_MS, ONLINE_MS, PRESENCE_PING_MS } from '../api/friends.ts';
import { befriend, signedInPhone } from './account-support.ts';
import { watchPokes } from './realtime-support.ts';
import { HIDE, SHOW } from './visibility-support.ts';

const BASE = process.env['ONLINE_BASE_URL'] ?? 'http://localhost:8888';
/** The sweep runs every 10 s; a change it finds is poked and read within a few seconds more. */
const SWEEP_MS = 10_000;
const BY_POKE_MS = 4_000;

let browser: Browser;
const errors: string[] = [];
let sam: Page;
let jo: Page;
let joContext: BrowserContext;
let joName = '';
let row: Locator;

beforeAll(async () => {
  const options = await fetch(`${BASE}/api/v1/auth/options`).catch(() => undefined);
  if (options?.ok !== true) {
    throw new Error(
      `No accounts at ${BASE}: BALLBATTLE_ACCOUNTS=1, pnpm build:online, netlify dev`,
    );
  }
  browser = await chromium.launch();
  const stem = crypto.randomUUID().slice(0, 6);
  const samName = `Sam_${stem}`;
  joName = `Jo_${stem}`;
  sam = await signedInPhone(browser, BASE, samName, errors);
  jo = await signedInPhone(browser, BASE, joName, errors);
  joContext = jo.context();
  await befriend(BASE, sam, jo, joName, samName);
  const socket = watchPokes(sam);
  await sam.goto(`${BASE}/?view=friends`);
  row = sam.locator('.friends .friends-row', { hasText: joName });
  await row.getByText('Online').waitFor();
  await socket.waitUp();
  // A fresh stack starts Realtime's replication with its first socket: give it a moment.
  await new Promise((resolve) => setTimeout(resolve, 1_000));
}, 120_000);

afterAll(async () => {
  await browser.close();
});

/** Every status word Jo's row shows over `ms`, read every 200 ms. */
async function statusesOver(ms: number): Promise<Set<string>> {
  const seen = new Set<string>();
  const until = Date.now() + ms;
  while (Date.now() < until) {
    seen.add(/Online|Offline|In a match/.exec((await row.textContent()) ?? '')?.[0] ?? '');
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return seen;
}

/** Jo opens the game again in a new tab: Online in Sam's list. */
async function joOpens(): Promise<void> {
  jo = await joContext.newPage();
  await jo.goto(`${BASE}/?view=friends`);
  await jo.locator('.friends-code-value').waitFor();
  await row.getByText('Online').waitFor({ timeout: BY_POKE_MS });
}

describe('presence by ping', () => {
  it('shows a closed tab as Offline within about 20 s', { timeout: 60_000 }, async () => {
    const closed = Date.now();
    await jo.close({ runBeforeUnload: true });
    await row.getByText('Offline').waitFor({ timeout: LEAVE_GRACE_MS + SWEEP_MS + BY_POKE_MS });
    expect(Date.now() - closed, 'not before the grace').toBeGreaterThan(LEAVE_GRACE_MS - 1_000);
    await joOpens();
  });

  it(
    'shows a page hidden past its grace as Offline, and shown again as Online within seconds',
    { timeout: 120_000 },
    async () => {
      const hid = Date.now();
      await jo.evaluate(HIDE);
      // A quick switch away and back never shows.
      expect(await statusesOver(HIDDEN_GRACE_MS - 5_000)).toStrictEqual(new Set(['Online']));
      await row.getByText('Offline').waitFor({ timeout: SWEEP_MS + 5_000 + BY_POKE_MS });
      expect(Date.now() - hid, 'not before the grace').toBeGreaterThan(HIDDEN_GRACE_MS - 1_000);
      const shown = Date.now();
      await jo.evaluate(SHOW);
      await row.getByText('Online').waitFor({ timeout: BY_POKE_MS });
      expect(Date.now() - shown).toBeLessThan(BY_POKE_MS);
    },
  );

  it('keeps a page that lost one ping Online', { timeout: 120_000 }, async () => {
    // Jo sits on Friends asking nothing (the safety read is every 300 s), so it pings; one is lost.
    const pings: number[] = [];
    jo.on('request', (request) => {
      if (request.url().endsWith('/api/v1/me/seen')) pings.push(Date.now());
    });
    let lost = 0;
    await jo.route(
      '**/api/v1/me/seen',
      async (route) => {
        lost += 1;
        await route.abort('internetdisconnected');
      },
      { times: 1 },
    );
    const statuses = await statusesOver(ONLINE_MS + PRESENCE_PING_MS);
    expect(lost, 'a ping was lost').toBe(1);
    expect(pings.length, 'and the next got through').toBeGreaterThanOrEqual(2);
    expect(statuses).toStrictEqual(new Set(['Online']));
  });

  it('keeps a page reloaded again and again Online', { timeout: 120_000 }, async () => {
    const statuses = statusesOver(5 * 6_000 + PRESENCE_PING_MS + SWEEP_MS);
    for (let i = 0; i < 5; i += 1) {
      await jo.reload();
      await jo.locator('.friends-code-value').waitFor();
      await new Promise((resolve) => setTimeout(resolve, 5_000));
    }
    expect(await statuses).toStrictEqual(new Set(['Online']));
    expect(errors).toStrictEqual([]);
  });

  it(
    'sends no ping with no friend online, and a friend coming online sees it Online, and it them, within seconds',
    { timeout: 180_000 },
    async () => {
      const samContext = sam.context();
      const pings: number[] = [];
      jo.on('request', (request) => {
        if (request.url().endsWith('/api/v1/me/seen')) pings.push(Date.now());
      });
      const joRow = jo.locator('.friends .friends-row', { hasText: /Sam_/ });
      await joRow.getByText('Online').waitFor();
      // Sam goes; once Jo's list says so, Jo has nobody to be seen by.
      await sam.close({ runBeforeUnload: true });
      await joRow.getByText('Offline').waitFor({ timeout: LEAVE_GRACE_MS + SWEEP_MS + BY_POKE_MS });
      const alone = Date.now();
      // Long enough for Jo to read as offline itself (the online window, then the sweep).
      await new Promise((resolve) => setTimeout(resolve, ONLINE_MS + SWEEP_MS));
      expect(
        pings.filter((at) => at > alone),
        'no ping with nobody to see it',
      ).toStrictEqual([]);
      // Sam opens the game: each sees the other Online within a couple of pokes.
      const opened = Date.now();
      sam = await samContext.newPage();
      await sam.goto(`${BASE}/?view=friends`);
      await sam
        .locator('.friends .friends-row', { hasText: joName })
        .getByText('Online')
        .waitFor({ timeout: 3 * BY_POKE_MS });
      await joRow.getByText('Online').waitFor({ timeout: 3 * BY_POKE_MS });
      expect(Date.now() - opened, 'both Online within seconds').toBeLessThan(3 * BY_POKE_MS);
      // And Jo, watched again, pings again.
      const watched = Date.now();
      await new Promise((resolve) => setTimeout(resolve, PRESENCE_PING_MS + 5_000));
      expect(pings.filter((at) => at > watched).length, 'pings again').toBeGreaterThanOrEqual(1);
      expect(errors).toStrictEqual([]);
    },
  );
});
