// The live draft (ADR 0095 phase 2) on two phones, for the online flows: each phone takes its pick
// when the draft says it is theirs, its own preferred balls first while they are in the pool, then
// the first ball left; both end in the series.
import type { Locator, Page } from 'playwright';

const stepOf = (page: Page): Locator => page.locator('#online-lineup .draft-step:visible');
const inSeries = (page: Page): boolean => /[?&]online=/.test(page.url());

/** Whose pick the phone's draft says it is: 'a' theirs, 'b' the friend's, 'done', or nothing. */
export const draftTurnOf = async (page: Page): Promise<string | null> =>
  stepOf(page)
    .locator('.draft-turn')
    .getAttribute('data-turn', { timeout: 500 })
    .catch(() => null);

/** The phone takes one ball: the first of `balls` still in the pool, else the first one left. */
export async function takeOne(page: Page, balls: readonly string[] = []): Promise<void> {
  const step = stepOf(page);
  const free = step.locator('.ball-grid button:not([aria-disabled="true"])');
  let ball: Locator | undefined;
  for (const id of balls) {
    const one = step.locator(`.ball-grid button[data-ball-id="${id}"]:not([aria-disabled="true"])`);
    if ((await one.count()) > 0) {
      ball = one;
      break;
    }
  }
  await (ball ?? free.first()).click();
  await step.locator('.screen-footer .hud-button-primary').click();
}

/** How many picks the phone's draft shows made, and how many it has in all. */
async function picksOf(page: Page): Promise<{ readonly made: number; readonly total: number }> {
  // The trays keep room for the largest draft: only the slots on show count.
  const slots = stepOf(page).locator('.draft-tray .draft-slot:visible');
  const empty = stepOf(page).locator('.draft-tray .draft-slot-empty:visible');
  const total = await slots.count();
  return { made: total - (await empty.count()), total };
}

/**
 * Both phones draft together until both are in the series (its id returned). Each takes its pick
 * as it comes, `balls` first. Within `ms`, else it fails saying where the draft stood. `left`:
 * stop with that many picks still to make (the clock's to take), returning ''.
 */
export async function draftTogether(
  sides: readonly { readonly page: Page; readonly balls?: readonly string[] }[],
  ms = 120_000,
  left = 0,
): Promise<string> {
  for (const { page } of sides) await page.waitForURL(/[?&]start=/, { timeout: 20_000 });
  const until = Date.now() + ms;
  while (!sides.every(({ page }) => inSeries(page))) {
    if (Date.now() > until) throw new Error('The draft never finished');
    let took = false;
    for (const { page, balls } of sides) {
      if (inSeries(page) || (await draftTurnOf(page)) !== 'a') continue;
      if (left > 0) {
        const { made, total } = await picksOf(page);
        if (total > 0 && made >= total - left) return '';
      }
      const mine = stepOf(page).locator(
        '.draft-tray[data-side="a"] .draft-slot:not(.draft-slot-empty)',
      );
      const before = await mine.count();
      await takeOne(page, balls);
      // Taken once the server answers: the player's tray holds one more ball (or the match began).
      await mine
        .nth(before)
        .waitFor({ timeout: 10_000 })
        .catch(() => undefined);
      took = true;
    }
    if (!took) await new Promise((done) => setTimeout(done, 200));
  }
  return new URL(sides[0]?.page.url() ?? '').searchParams.get('online') ?? '';
}
