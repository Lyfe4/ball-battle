// The player's progress follows them (ADR 0102), through the real page against `netlify dev`: what a
// phone has seen reaches the account and a second phone learns it; "Your picks" against the bot is
// one total on both; a phone whose storage was wiped waits for `/me` instead of guiding a player
// who has played; a session ended on another phone wipes this one as Log out would, and what it
// learns while nobody is signed in joins the next account and nothing of the last. Chromium only,
// iPhone Safari's visible size, like the other online flows.
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { signedInPhone, signInWith } from './account-support.ts';
import { PHONE } from './live-support.ts';
import { asOnlineFlowDevice } from './online-device-support.ts';
import { allowLocalRealtime } from './realtime-support.ts';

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

/** The facts `/me` says the page's player has seen. */
const factsOf = (page: Page) =>
  page.evaluate(async () => {
    const me = (await (await fetch('/api/v1/me')).json()) as { progress?: { facts: string[] } };
    return me.progress?.facts ?? [];
  });

const stored = (page: Page, key: string) =>
  page.evaluate((name) => localStorage.getItem(name), key);

/** A second phone, signed in to the account of `email` (no username step: it has one). */
async function secondPhone(email: string): Promise<Page> {
  const context = await browser.newContext({ viewport: PHONE });
  await asOnlineFlowDevice(context);
  await allowLocalRealtime(context, BASE);
  const page = await context.newPage();
  await page.goto(`${BASE}/?view=signin`);
  await page.getByRole('button', { name: 'I’m 16 or older' }).click();
  await signInWith(page, email);
  return page;
}

describe('progress on the account', () => {
  it('follows the player to a second phone, picks and all', { timeout: 120_000 }, async () => {
    const username = `Pro_${crypto.randomUUID().slice(0, 8)}`;
    const email = `${username.toLowerCase()}@example.com`;
    const phone = await signedInPhone(browser, BASE, username, errors);
    // The phone has seen the Archer's tip and finished two bot rounds, one with the favoured ball.
    await phone.evaluate((device) => {
      localStorage.setItem('ballbattle.hintsSeen', 'archer');
      localStorage.setItem(
        'ballbattle.botPicks',
        JSON.stringify({
          device,
          series: 1,
          rounds: 2,
          favoured: 1,
          acked: null,
          lifetime: { rounds: 2, favoured: 1 },
          counted: [42],
        }),
      );
    }, crypto.randomUUID());
    // The next visit's `/me` sends what the account lacks: no call of its own to read it.
    await phone.goto(BASE);
    await expect.poll(() => factsOf(phone), { timeout: 15_000 }).toContain('hint:archer');
    expect(await factsOf(phone)).toContain('first:done');
    await expect
      .poll(
        async () =>
          (JSON.parse((await stored(phone, 'ballbattle.botPicks')) ?? '{}') as { acked?: unknown })
            .acked,
      )
      .toStrictEqual({ series: 1, rounds: 2, favoured: 1 });

    // A second phone learns it as it signs in: the tip never shows again there.
    const laptop = await secondPhone(email);
    await laptop.goto(BASE);
    await expect.poll(() => stored(laptop, 'ballbattle.hintsSeen')).toBe('archer');
    // Your picks: one total, on the phone that never played them.
    await laptop.getByRole('button', { name: `Profile, ${username}` }).click();
    // Read with the record: the card holds its place with placeholders until then.
    const picks = laptop.locator('.profile-picks:not([data-loading]) .profile-fact');
    await picks.first().waitFor();
    expect(await picks.allInnerTexts()).toStrictEqual(['Favoured\n50%', 'Rounds\n2']);

    // Safari's wipe of the laptop's storage: home waits for `/me` (the player hint), then knows the
    // player is past the first series rather than guiding them through it again.
    await laptop.goto(BASE);
    await laptop.evaluate(() => {
      localStorage.clear();
    });
    await laptop.reload();
    await expect.poll(() => stored(laptop, 'ballbattle.firstSeries')).toBe('done');
    // The whole home, the box over Play with it: not a first visit's.
    await laptop.locator('.play-box').waitFor();
    expect(await stored(laptop, 'ballbattle.hintsSeen')).toBe('archer');
    expect(errors).toStrictEqual([]);
  });

  it(
    'wipes a phone whose session ended elsewhere, and gives the next account only what came after',
    { timeout: 120_000 },
    async () => {
      const username = `End_${crypto.randomUUID().slice(0, 8)}`;
      const email = `${username.toLowerCase()}@example.com`;
      const phone = await signedInPhone(browser, BASE, username, errors);
      await phone.evaluate(() => {
        localStorage.setItem('ballbattle.hintsSeen', 'archer');
      });
      await phone.goto(BASE);
      await expect.poll(() => factsOf(phone), { timeout: 15_000 }).toContain('hint:archer');

      // Deleted from the second phone: the first learns of it from its next `/me` and starts
      // afresh, as Log out would have left it.
      const laptop = await secondPhone(email);
      await laptop.goto(BASE);
      await laptop.getByRole('button', { name: `Profile, ${username}` }).click();
      await laptop.getByRole('button', { name: 'Delete account', exact: true }).click();
      await laptop.getByRole('button', { name: 'Delete', exact: true }).click();
      await laptop.waitForURL(`${BASE}/`);
      // Its next `/me` says nobody: it forgets the player and loads again (read across that reload).
      await phone.reload();
      const keys = () =>
        phone.evaluate(() => Object.keys(localStorage).sort()).catch(() => ['(loading)']);
      await expect.poll(keys, { timeout: 15_000 }).not.toContain('ballbattle.online.account');
      await phone.waitForLoadState('load');
      expect(await keys()).not.toContain('ballbattle.hintsSeen');

      // Nobody signed in, the phone sees the Venom's tip; then a new account signs in on it.
      await phone.evaluate(() => {
        localStorage.setItem('ballbattle.hintsSeen', 'venom');
      });
      const next = `Nxt_${crypto.randomUUID().slice(0, 8)}`;
      await phone.goto(`${BASE}/?view=signin`);
      await phone.getByRole('button', { name: 'I’m 16 or older' }).click();
      await signInWith(phone, `${next.toLowerCase()}@example.com`, 'Choose a username');
      await phone.getByLabel('Username').fill(next);
      await phone.getByRole('button', { name: 'Save' }).click();
      await phone.getByRole('heading', { name: 'Friends', exact: true }).waitFor();
      await phone.goto(BASE);
      await expect.poll(() => factsOf(phone), { timeout: 15_000 }).toContain('hint:venom');
      expect(await factsOf(phone)).not.toContain('hint:archer');
      // The browser logs each `/me` that answered nobody (401) after the deletion: expected here.
      const unexpected = errors.filter((error) => !error.includes('status of 401'));
      expect(unexpected, unexpected.join(' | ')).toStrictEqual([]);
    },
  );

  it('starts over everywhere after Show all tips again', { timeout: 120_000 }, async () => {
    const username = `Tip_${crypto.randomUUID().slice(0, 8)}`;
    const email = `${username.toLowerCase()}@example.com`;
    const phone = await signedInPhone(browser, BASE, username, errors);
    await phone.evaluate(() => {
      localStorage.setItem('ballbattle.hintsSeen', 'archer');
    });
    await phone.goto(BASE);
    await expect.poll(() => factsOf(phone), { timeout: 15_000 }).toContain('hint:archer');
    const laptop = await secondPhone(email);
    await laptop.goto(BASE);
    await expect.poll(() => stored(laptop, 'ballbattle.hintsSeen')).toBe('archer');

    // Pressed on the phone: the account starts over, a new generation with nothing seen.
    await phone.getByRole('button', { name: 'Settings' }).first().click();
    await phone.getByRole('button', { name: 'Show all tips again' }).click();
    const generationOf = (page: Page) =>
      page.evaluate(async () => {
        const me = (await (await fetch('/api/v1/me')).json()) as {
          progress?: { generation: number; facts: string[] };
        };
        return me.progress;
      });
    await expect
      .poll(() => generationOf(phone), { timeout: 15_000 })
      .toStrictEqual({ generation: 1, facts: [] });
    // The laptop's next visit takes the account's set: the Archer's tip shows there again too.
    await laptop.reload();
    await expect.poll(() => stored(laptop, 'ballbattle.hintsSeen')).toBeNull();
    expect(await generationOf(laptop)).toStrictEqual({ generation: 1, facts: [] });
    // The deleted account's phones above logged their 401s into the same list: expected there.
    const unexpected = errors.filter((error) => !error.includes('status of 401'));
    expect(unexpected, unexpected.join(' | ')).toStrictEqual([]);
  });
});
