// The live draft to its end at Best of 5 (ADR 0095 phase 2), two phones: twelve picks taken on the
// phones, with either the sender or the friend making the last one, then round 1 starts on both;
// and the clock taking the last pick, the match starting all the same. Staging froze here
// (2026-11-30): a Best of 5 draft's last answer carried each side's 6 balls where the page reads a
// lineup of at most 5, so the last pick never showed and round 1 never began. Every other online
// flow drafts a Best of 3 (4 balls a side, `online-device-support.ts`), which fitted. On the way,
// the turn banner: "Your pick: 1 of 2" with its countdown on the friend's double pick, the pool
// lit. Chromium only, against `netlify dev` (`pnpm test:online`).
import type { Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DRAFT_LEAD_MS, DRAFT_PICK_MS } from '../api/start.ts';
import { draftTogether, draftTurnOf, takeOne } from './draft-online-support.ts';
import { agreed, closePhones, openPhones, panelOf, phone, type Phones } from './live-support.ts';

const BASE = process.env['ONLINE_BASE_URL'] ?? 'http://localhost:8888';
let phones: Phones;
beforeAll(async () => {
  phones = await openPhones(BASE, process.env['ONLINE_ENGINE']);
});
afterAll(async () => {
  await closePhones(phones);
});

const CARD = '#online-series .pick-clock:is([data-kind="yours"], [data-kind="theirs"])';
const stepOf = (page: Page) => page.locator('#online-lineup .draft-step:visible');

/** A phone that plays its friends Best of 5 (the game's default; the flows' devices chose 3). */
async function bestOf5Phone(): Promise<Page> {
  const page = await phone(phones);
  // The key by name (modes.ts reads the build's switches): the friend's length, Best of 5.
  await page.context().addInitScript(() => {
    localStorage.setItem('ballbattle.friendBestOf', '5');
  });
  return page;
}

type Role = 'sender' | 'friend';

/**
 * Two phones on a Best of 5 draft whose last pick is `last`'s (whoever drafts first: the toss).
 * A draft the toss gave the other way is left to the server, and two new phones try again.
 */
async function draftWithLast(last: Role | 'either') {
  for (let tries = 0; tries < 8; tries += 1) {
    const sender = await bestOf5Phone();
    const friend = await bestOf5Phone();
    await agreed(BASE, sender, friend);
    // The coin lands, then the banner says whose pick it is on both.
    await expect
      .poll(async () => [await draftTurnOf(sender), await draftTurnOf(friend)].toSorted(), {
        timeout: DRAFT_LEAD_MS + 10_000,
      })
      .toStrictEqual(['a', 'b']);
    const first: Role = (await draftTurnOf(sender)) === 'a' ? 'sender' : 'friend';
    if (last === 'either' || first === last) return { sender, friend, last: first };
    await sender.context().close();
    await friend.context().close();
  }
  throw new Error(`The toss never gave the ${last} the last pick`);
}

/** Round 1 under way on both phones: the match's pick card, and no forfeit. */
async function round1On(pages: readonly Page[]): Promise<void> {
  for (const page of pages) {
    await page.waitForURL(/[?&]online=/, { timeout: 20_000 });
    await page.locator(CARD).waitFor({ timeout: 20_000 });
    expect(
      await panelOf(page)
        .getByText(/forfeit|didn’t arrive|That didn’t work/i)
        .count(),
    ).toBe(0);
  }
}

describe('a Best of 5 live draft to its end', () => {
  let lastFirst: Role | undefined;

  it(
    'takes all twelve picks on the phones, the last by whoever drafts first, then plays round 1',
    { timeout: 240_000 },
    async () => {
      const { sender, friend, last } = await draftWithLast('either');
      lastFirst = last;
      const first = last === 'sender' ? sender : friend;
      const second = first === sender ? friend : sender;
      expect(await stepOf(first).locator('.draft-turn-text').innerText()).toBe('Your pick');
      expect(await stepOf(first).locator('.draft-pool').getAttribute('data-turn')).toBe('a');
      await takeOne(first);
      // The other drafts twice in a row: the banner says which, with its seconds running down.
      const banner = stepOf(second).locator('.draft-turn[data-turn="a"]');
      await banner.waitFor({ timeout: 10_000 });
      expect(await banner.locator('.draft-turn-text').innerText()).toBe('Your pick: 1 of 2');
      expect(await banner.locator('.draft-turn-seconds').innerText()).toMatch(/^\d+ s$/);
      expect(await banner.locator('.draft-turn-bar').isVisible()).toBe(true);
      expect(await stepOf(first).locator('.draft-turn-text').innerText()).toMatch(/ picking…$/);
      await draftTogether([{ page: sender }, { page: friend }]);
      await round1On([sender, friend]);
      expect(phones.errors).toStrictEqual([]);
    },
  );

  it(
    'takes all twelve picks with the other player making the last one',
    { timeout: 360_000 },
    async () => {
      const other: Role = lastFirst === 'friend' ? 'sender' : 'friend';
      const { sender, friend } = await draftWithLast(other);
      await draftTogether([{ page: sender }, { page: friend }]);
      await round1On([sender, friend]);
      expect(phones.errors).toStrictEqual([]);
    },
  );

  it('plays round 1 when the clock takes the last pick', { timeout: 240_000 }, async () => {
    const { sender, friend } = await draftWithLast('either');
    // Every pick but the last; the last runs out and the server takes it.
    expect(await draftTogether([{ page: sender }, { page: friend }], 120_000, 1)).toBe('');
    await Promise.all(
      [sender, friend].map((page) =>
        page.waitForURL(/[?&]online=/, { timeout: DRAFT_PICK_MS + 15_000 }),
      ),
    );
    await round1On([sender, friend]);
    expect(phones.errors).toStrictEqual([]);
  });
});
