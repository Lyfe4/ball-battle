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

type Box = NonNullable<Awaited<ReturnType<Locator['boundingBox']>>>;

const overlaps = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

/** Every shown box of `selector` in the phone's draft, in the window's pixels. */
async function boxesOf(page: Page, selector: string): Promise<Box[]> {
  const boxes = await Promise.all(
    (await stepOf(page).locator(selector).all()).map((node) => node.boundingBox()),
  );
  return boxes.filter((box): box is Box => box !== null && box.width > 0);
}

/**
 * The phone's first draft's coach as drawn (ADR 0095 addendum of 2026-12-06): its title, whether
 * it has settled, what it covers of what the player needs (the turn banner with its clock, the main
 * action, the pool's first row), whether that first row shows above the main action without a
 * scroll, and where the parts round it sit on the page (to see nothing move as it settles).
 */
export async function draftCoachOf(page: Page): Promise<{
  readonly title: string | null;
  readonly settled: boolean;
  readonly covers: readonly string[];
  readonly firstRowSeen: boolean;
  readonly places: Readonly<Record<string, string>>;
}> {
  const coach = stepOf(page).locator('.draft-guide');
  const [own] = await boxesOf(page, '.draft-guide');
  const tiles = await boxesOf(page, '.draft-pool .ball-tile');
  const top = Math.min(...tiles.map((tile) => tile.y));
  const firstRow = tiles.filter((tile) => tile.y < top + 4);
  const [action] = await boxesOf(page, '.screen-footer .hud-button-primary');
  const turn = await boxesOf(page, '.draft-turn');
  const covers = [
    ...turn.filter((box) => own !== undefined && overlaps(own, box)).map(() => 'the turn banner'),
    ...(own !== undefined && action !== undefined && overlaps(own, action)
      ? ['the main action']
      : []),
    ...firstRow.filter((box) => own !== undefined && overlaps(own, box)).map(() => 'the pool'),
  ];
  const height = page.viewportSize()?.height ?? 0;
  const scrollY = Number(await page.evaluate('scrollY'));
  const places: Record<string, string> = {};
  for (const selector of ['.draft-trays', '.draft-turn', '.draft-pool']) {
    const [box] = await boxesOf(page, selector);
    places[selector] =
      box === undefined
        ? 'none'
        : `${String(Math.round(box.x))},${String(Math.round(box.y + scrollY))}`;
  }
  return {
    title: own === undefined ? null : await coach.locator('.coach-title').textContent(),
    settled: own !== undefined && (await coach.getAttribute('data-settled')) !== null,
    covers,
    firstRowSeen: firstRow.every(
      (box) => box.y >= 0 && box.y + box.height <= (action?.y ?? height),
    ),
    places,
  };
}

/**
 * What of the phone's draft is not wholly in its window as it stands: the main action, the turn
 * banner, the chosen ball's comparison and, at the top of the page, the pool's first row. Sideways the main action is in the
 * left column, sticky under the banner (2026-12-07: it was cut off at 812 x 375 and off at 667 x 320).
 */
export async function draftOutOfView(page: Page): Promise<string[]> {
  const height = page.viewportSize()?.height ?? 0;
  const seen = (box: Box | undefined) =>
    box !== undefined && box.y >= 0 && Math.round(box.y + box.height) <= height;
  const [action] = await boxesOf(page, '.screen-footer .hud-button-primary');
  const [turn] = await boxesOf(page, '.draft-turn');
  const tiles = await boxesOf(page, '.draft-pool .ball-tile');
  const top = Math.min(...tiles.map((tile) => tile.y));
  const atTop = Number(await page.evaluate('scrollY')) === 0;
  // The chosen ball against theirs (2026-12-06): the strip just above the main action, upright
  // once they have picked, sideways from the start.
  const upright = height > (page.viewportSize()?.width ?? 0);
  const [compare] = await boxesOf(page, '.versus-strip');
  const theirs = await stepOf(page)
    .locator('.draft-tray[data-side="b"] .draft-slot:not(.draft-slot-empty)')
    .count();
  const compared =
    compare === undefined
      ? upright && theirs === 0
      : seen(compare) && compare.y + compare.height <= (action?.y ?? 0);
  return [
    ...(seen(action) ? [] : ['the main action']),
    ...(seen(turn) ? [] : ['the turn banner']),
    ...(compared ? [] : ['the versus strip']),
    ...(!atTop || tiles.filter((tile) => tile.y < top + 4).every(seen) ? [] : ["the pool's row"]),
  ];
}

/**
 * What of a round's pick (ADR 0106) is not wholly in the phone's window at the page's top, with
 * Plan ahead closed: the banner, the pick clock, every ball's row and the Plan ahead row, or with
 * nothing shown the table, its key and its action (the addendum of 2026-12-07); and any answer row
 * without exactly one mark and its words, or table row without a mark for each of theirs. Empty
 * when it all fits.
 */
export async function pickOutOfView(page: Page): Promise<string[]> {
  const height = page.viewportSize()?.height ?? 0;
  await page.evaluate('scrollTo(0, 0)');
  const panel = page.locator('#online-series');
  const parts = await panel
    .locator(
      ':is(.series-banner, .pick-clock, .pick-row, .pick-plan-summary, .pick-table-row, .pick-table-go, .pick-table .quick-legend):visible',
    )
    .all();
  const out: string[] = [];
  for (const part of parts) {
    const box = await part.boundingBox();
    if (box === null || box.width === 0) continue;
    if (box.y < 0 || Math.round(box.y + box.height) > height) {
      const name = (await part.getAttribute('class')) ?? '';
      out.push(`${name} at ${box.y.toFixed(0)}-${(box.y + box.height).toFixed(0)}`);
    }
  }
  const table = await panel.locator('.pick-table-row:visible').all();
  const columns = await panel
    .locator('.pick-table-head:visible')
    .first()
    .locator('.pick-table-face')
    .count();
  for (const row of table) {
    if ((await row.locator('.pick-table-mark').count()) !== columns)
      out.push('a row of the table short');
  }
  const rows = await panel.locator('.pick-row:visible').all();
  if (rows.length === 0 && table.length === 0) out.push('no pick rows');
  for (const row of rows) {
    if ((await row.locator('.pick-row-badge').count()) !== 1) out.push('a row without one mark');
    if ((await row.locator('.pick-row-lean').count()) !== 1) out.push('a row without its words');
  }
  return out;
}
