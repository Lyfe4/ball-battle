// Live and by turns wait side by side (ADR 0089 addendum of 2026-11-29), through the real page:
// Sam sends Jo a challenge by turns, then challenges Robin live. Both stand: Robin's banner comes
// up while Sam waits in the lobby, and Jo's challenge by turns still waits in Friends, never called
// off. `netlify dev` serving an online build with accounts and play by turns (BALLBATTLE_TURNS=1,
// VITE_TURNS=1); three phones, Chromium only.
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { befriend, signedInPhone } from './account-support.ts';
import { buildLineup, friendHow, sendChallenge } from './live-support.ts';
import { socketOf } from './realtime-support.ts';

const BASE = process.env['ONLINE_BASE_URL'] ?? 'http://localhost:8888';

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

const friendsOf = (page: Page) => page.locator('.friends');
const banner = (page: Page) => page.getByRole('region', { name: 'Challenge' });
const badge = (page: Page) =>
  page.locator('.tab-bar-tab[data-tab="friends"] .tab-bar-badge:visible');

/** `from` opens `to`'s sheet on Friends and its Challenge: "Who do you want to play?". */
async function whoSheet(from: Page, to: string) {
  await from.goto(`${BASE}/?view=friends`);
  await friendsOf(from).locator('.friends-row', { hasText: to }).locator('.friends-open').click();
  await from
    .getByRole('dialog', { name: to })
    .getByRole('button', { name: `Challenge ${to}` })
    .click();
}

describe('live and by turns side by side', () => {
  it(
    'a live challenge to one friend leaves a challenge by turns to another waiting',
    { timeout: 240_000 },
    async () => {
      const stem = crypto.randomUUID().slice(0, 6);
      const [sam, jo, robin] = [`Sam_${stem}`, `Jo_${stem}`, `Robin_${stem}`];
      const one = await signedInPhone(browser, BASE, sam, errors);
      const two = await signedInPhone(browser, BASE, jo, errors);
      const three = await signedInPhone(browser, BASE, robin, errors);
      await befriend(BASE, one, two, jo, sam);
      await befriend(BASE, one, three, robin, sam);
      for (const page of [two, three]) {
        await page.goto(BASE);
        await socketOf(page).waitUp();
      }

      // By turns to Jo: the lineup in place, then Sent to Jo.
      await friendHow(one, BASE, 'By turns');
      await whoSheet(one, jo);
      await one
        .getByRole('dialog', { name: 'Who do you want to play?' })
        .getByRole('button', { name: /^Play .* by turns, / })
        .click();
      await buildLineup(one, 'Send challenge');
      await one.getByRole('heading', { name: `Sent to ${jo}` }).waitFor();
      await badge(two).getByText('1', { exact: true }).waitFor({ timeout: 10_000 });

      // Live to Robin: Sam waits in the lobby and Robin's banner comes up.
      await friendHow(one, BASE, 'Live');
      await whoSheet(one, robin);
      await socketOf(one).waitUp();
      await sendChallenge(one, `Waiting for ${robin}`);
      await banner(three)
        .getByText(`${sam} challenges you`, { exact: true })
        .waitFor({ timeout: 10_000 });

      // Jo's challenge by turns still waits: the badge stays, and Accept is in Friends.
      await two.goto(`${BASE}/?view=friends`);
      await friendsOf(two)
        .getByRole('button', { name: `Accept ${sam}’s challenge` })
        .waitFor();
      await badge(two).getByText('1', { exact: true }).waitFor();
      // And Sam is still waiting for Robin.
      expect(await one.getByRole('heading', { name: `Waiting for ${robin}` }).isVisible()).toBe(
        true,
      );
      expect(errors).toStrictEqual([]);
      for (const page of [one, two, three]) await page.context().close();
    },
  );
});
