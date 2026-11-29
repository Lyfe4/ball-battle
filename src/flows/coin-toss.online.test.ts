// The live coin toss after the draft (ADR 0061, ADR 0095 phase 2), two phones: the draft's toss
// decides who drafts first, and the other side shows first in round 1, so a drafted live match
// never tosses again. Both phones see the toss on the draft ("You won the toss" on one), then round
// 1's first pick opens on both with no coin, the side that drafted second showing first. (Reveal's
// live coin itself, timed by the server for both phones, belongs to a start made before the draft:
// ADR 0061's flows ran here until ruleset 26 drafted every live match.) Chromium only, against
// `netlify dev` (`pnpm test:online`).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { draftTogether, draftTurnOf } from './draft-online-support.ts';
import { agreed, closePhones, openPhones, phone, type Phones } from './live-support.ts';

const BASE = process.env['ONLINE_BASE_URL'] ?? 'http://localhost:8888';
let phones: Phones;
beforeAll(async () => {
  phones = await openPhones(BASE, process.env['ONLINE_ENGINE']);
});
afterAll(async () => {
  await closePhones(phones);
});

const CARD = '#online-series .pick-clock:is([data-kind="yours"], [data-kind="theirs"])';

describe('a live Reveal match after its draft', () => {
  it(
    'never tosses again: the side that drafted second shows first',
    { timeout: 180_000 },
    async () => {
      const sender = await phone(phones);
      const friend = await phone(phones);
      await agreed(BASE, sender, friend);
      await sender.locator('#online-lineup .draft-step:visible').waitFor();
      await friend.locator('#online-lineup .draft-step:visible').waitFor();
      const first = (await draftTurnOf(sender)) === 'a' ? sender : friend;
      const second = first === sender ? friend : sender;
      expect(await first.locator('.draft-turn-text:visible').innerText()).toMatch(
        /^You won the toss/,
      );
      await draftTogether([{ page: sender }, { page: friend }]);
      for (const page of [sender, friend]) await page.locator(CARD).waitFor({ timeout: 20_000 });
      // No coin on either phone: the draft's toss stands.
      for (const page of [sender, friend]) {
        expect(await page.locator('#online-series .coin-toss:visible').count()).toBe(0);
      }
      expect(await second.locator(CARD).getAttribute('data-kind')).toBe('yours');
      expect(await first.locator(CARD).getAttribute('data-kind')).toBe('theirs');
      expect(phones.errors).toStrictEqual([]);
    },
  );
});
