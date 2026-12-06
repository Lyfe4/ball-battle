// The live coin toss after the draft (ADR 0061, ADR 0095 phase 2), two phones: the draft's toss
// decides who drafts first, and the other side shows first in round 1, so a drafted live match
// never tosses again. Both phones see the draft's coin toss land together, from the server's clock
// (2026-11-30): "You pick first" on one, "… picks first, so you show first in round 1" on the
// other, then "You won the toss" on the first drafter; round 1's first pick opens on both with no
// coin, the side that drafted second showing first. The phones are held sideways, the smallest
// (667 x 320) and the common (812 x 375): the main action, the turn banner and the pool's first row
// stay in view through the toss, the first draft's coach and a pick (2026-12-07). (Reveal's
// live coin itself, timed by the server for both phones, belongs to a start made before the draft:
// ADR 0061's flows ran here until ruleset 26 drafted every live match.) Chromium only, against
// `netlify dev` (`pnpm test:online`).
import type { Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { draftOutOfView, draftTogether, draftTurnOf, takeOne } from './draft-online-support.ts';
import {
  agreed,
  closePhones,
  openPhones,
  phone,
  SIDEWAYS,
  SIDEWAYS_LARGE,
  type Phones,
} from './live-support.ts';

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
      const sender = await phone(phones, SIDEWAYS);
      const friend = await phone(phones, SIDEWAYS_LARGE);
      await agreed(BASE, sender, friend);
      await sender.locator('#online-lineup .draft-step:visible').waitFor();
      await friend.locator('#online-lineup .draft-step:visible').waitFor();
      const inView = async (when: string) => {
        for (const page of [sender, friend]) {
          expect(
            await draftOutOfView(page),
            `${when}, ${String(page.viewportSize()?.width)}`,
          ).toStrictEqual([]);
        }
      };
      await inView('the toss');
      // One coin toss on both phones, landing together on the server's clock.
      const landed = async (page: Page): Promise<{ at: number; words: string }> => {
        const words = page.locator('#online-lineup .draft-pool .coin-toss-words:visible', {
          hasText: /picks? first/,
        });
        await words.waitFor({ timeout: 20_000 });
        return { at: Date.now(), words: await words.innerText() };
      };
      const [senderToss, friendToss] = await Promise.all([landed(sender), landed(friend)]);
      expect(Math.abs(senderToss.at - friendToss.at)).toBeLessThan(1_500);
      const said = [senderToss.words, friendToss.words];
      expect(said.filter((words) => words === 'You pick first')).toHaveLength(1);
      expect(
        said.filter((words) => /^.+ picks first, so you show first in round 1$/.test(words)),
      ).toHaveLength(1);
      await expect
        .poll(async () => [await draftTurnOf(sender), await draftTurnOf(friend)].toSorted(), {
          timeout: 10_000,
        })
        .toStrictEqual(['a', 'b']);
      const first = (await draftTurnOf(sender)) === 'a' ? sender : friend;
      const second = first === sender ? friend : sender;
      expect(first === sender ? senderToss.words : friendToss.words).toBe('You pick first');
      // The banner says whose pick it is: the winner's, in their pick colour (2026-11-30).
      expect(await first.locator('.draft-turn-text:visible').innerText()).toBe('Your pick');
      await inView('the first pick due, the coach up');
      await takeOne(first);
      await second.locator('.draft-turn[data-turn="a"]:visible').waitFor({ timeout: 10_000 });
      await inView('a pick made');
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
