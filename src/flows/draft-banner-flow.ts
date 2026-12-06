// The draft's sticky turn banner, its Pick for me and the pool's hint marks (2026-12-01, found on
// an iPhone in Safari on staging), at the project's size:
// - scrolled, the banner never touches the top edge: a strip of the page colour (the theme colour)
//   is there, fixed to the window, so Safari tints its bars dark, never the banner's pink; before
//   the page scrolls the strip covers nothing;
// - Pick for me sits wholly inside the banner, its slab too, with even room above and below, in the
//   player's pick and its last seconds (live's look, set by the banner's own attributes here), and
//   its tap target is 48 px tall;
// - while the bot picks, the pool's balls dim and every hint mark (▲ / ▼ and the small ball it is
//   against) is still on top of its ball, at full strength (a hit test at each mark's centre).
// Every state passes axe and the controls' look.
import { expect } from 'vitest';
import indexHtml from '../../index.html?raw';
import { userEvent } from 'vitest/browser';
import { BOT_LEVEL_STORAGE_KEY } from '../app/bot-level.ts';
import { SERIES_SETUP_STORAGE_KEY, SERIES_STORAGE_KEY } from '../app/series-save.ts';
import { READY_CARD_STORAGE_KEY, TIPS_STORAGE_KEY } from '../app/tips.ts';
import { check, linesOf, serious } from './a11y-flow.ts';
import { controlProblems } from './controls-look-flow.ts';
import { frames, settle, until, visible } from './page-support.ts';
import { PICKING_KEY } from './picking-key.ts';
import { follow, onScreen, openAs } from './shell-routes-support.ts';

/** Half a pixel: two edges placed by the same rules. */
const SAME = 0.5;
/** Pick for me's tap target, however compact it is drawn. */
const REACH = 48;
/** The step's gap (tokens.css' --space-gap): between the stuck trays and the banner, sideways. */
const GAP = 12;

const banner = () => visible('.draft-turn')[0];
const turn = () => banner()?.dataset['turn'];

/** Problems found along the way, reported together at the end. */
const found: string[] = [];

async function checkState(where: string): Promise<void> {
  await settle();
  found.push(...controlProblems(where, document.getElementById('stage') ?? document));
  const a11y = serious(await check(where));
  if (a11y.length > 0) found.push(`${where}: ${linesOf(a11y)}`);
}

/** `color` as the browser writes a computed colour. */
function computed(color: string): string {
  const probe = document.createElement('span');
  probe.style.color = color;
  document.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

/** Opens a draft against the Normal bot and waits for the player's first pick. */
export async function openDraft(): Promise<void> {
  found.length = 0;
  localStorage.removeItem(PICKING_KEY);
  localStorage.setItem(READY_CARD_STORAGE_KEY, 'off');
  localStorage.setItem(TIPS_STORAGE_KEY, 'off');
  localStorage.setItem(BOT_LEVEL_STORAGE_KEY, 'normal');
  for (const key of [SERIES_STORAGE_KEY, SERIES_SETUP_STORAGE_KEY]) localStorage.removeItem(key);
  await openAs({ online: false, accounts: false }, '');
  await follow('');
  await onScreen('home');
  await userEvent.click(visible('.home-play')[0] ?? document.body);
  await until(() => location.search.includes('step=draft'), 5_000, 'the draft');
  await until(() => visible('.draft-pool > .coin-toss').length === 0, 8_000, 'the toss to end');
  await until(() => turn() === 'a', 5_000, 'the player’s pick');
}

/** The strip over the banner: fixed to the window's top, the page colour, as tall as `top`. */
function checkStrip(where: string): number {
  const root = banner();
  expect(root, `${where}: the banner`).toBeDefined();
  if (root === undefined) return 0;
  // Its own element (a hit on the banner's ::before was the pink banner to Safari, 2026-12-06).
  const node = document.querySelector<HTMLElement>('.draft-step .draft-top-strip');
  expect(node, `${where}: the strip`).not.toBeNull();
  if (node === null) return 0;
  const strip = getComputedStyle(node);
  expect(strip.pointerEvents, `${where}: Safari's hit test finds the strip`).not.toBe('none');
  const hit = document.elementFromPoint(window.innerWidth / 2, 1);
  expect(hit, `${where}: the top edge is the strip`).toBe(node);
  expect(strip.position, `${where}: the strip is fixed`).toBe('fixed');
  expect(strip.top, `${where}: the strip at the top edge`).toBe('0px');
  const height = Number.parseFloat(strip.height);
  expect(height, `${where}: the strip has height`).toBeGreaterThan(0);
  const page = getComputedStyle(document.body).backgroundColor;
  expect(strip.backgroundColor, `${where}: the strip is the page colour`).toBe(page);
  // The page's own head (the test's is the runner's).
  const head = new DOMParser().parseFromString(indexHtml, 'text/html');
  const theme = head.querySelector('meta[name="theme-color"]')?.getAttribute('content');
  expect(theme, `${where}: the page names a theme colour`).toBeDefined();
  expect(computed(theme ?? ''), `${where}: the theme colour is the page's`).toBe(page);
  // Fixed to the window: no ancestor makes a box for it (a transform, a filter, a containment).
  for (let up = node.parentElement; up !== null; up = up.parentElement) {
    const style = getComputedStyle(up);
    const boxes =
      style.transform !== 'none' ||
      style.filter !== 'none' ||
      style.perspective !== 'none' ||
      /paint|layout|strict|content/.test(style.contain) ||
      /transform|filter/.test(style.willChange);
    expect(boxes, `${where}: ${up.className || up.tagName} holds the strip`).toBe(false);
  }
  return height;
}

/** Before a scroll the strip lies on the page's own top padding: it covers nothing. */
export function checkUnscrolled(where: string): void {
  window.scrollTo(0, 0);
  const height = checkStrip(where);
  const head = visible('.draft-step .screen-header')[0]?.getBoundingClientRect();
  expect(
    (head?.top ?? 0) + SAME,
    `${where}: the strip (${String(height)} px) above the header`,
  ).toBeGreaterThanOrEqual(height);
}

/** Scrolled to the pool's end: the banner stuck under the strip, never at the top edge. */
export async function checkScrolled(where: string): Promise<boolean> {
  const doc = document.documentElement;
  window.scrollTo(0, doc.scrollHeight);
  await frames(2);
  const height = checkStrip(where);
  const box = banner()?.getBoundingClientRect();
  if (window.scrollY === 0) return false;
  // A phone turned sideways sticks the trays under the strip and the banner under them, a gap
  // apart (2026-12-06): the comparison stays in view there.
  const sideways =
    matchMedia('(min-aspect-ratio: 5/4)').matches &&
    !matchMedia('(min-width: 64rem) and (min-aspect-ratio: 5/4)').matches;
  const trays = visible('.draft-trays')[0]?.getBoundingClientRect();
  if (sideways) {
    expect(trays?.top, `${where}: the trays stuck just under the strip`).toBeCloseTo(height, 0);
  }
  const under = sideways ? (trays?.bottom ?? 0) + GAP : height;
  expect(box?.top, `${where}: the banner stuck just under the strip`).toBeCloseTo(under, 0);
  // Every scrolled thing under the strip is drawn under it: the strip paints above the pool.
  const grid = visible('.draft-pool')[0]?.getBoundingClientRect();
  expect((grid?.top ?? 0) < 0, `${where}: the pool scrolled under the strip`).toBe(true);
  return true;
}

/** Pick for me inside the banner, slab and all, with even room and a 48 px tap target. */
export function checkPickForMe(where: string, even: boolean): void {
  const pick = visible('.draft-pick-for-me')[0];
  const root = banner();
  expect(pick, `${where}: Pick for me shows`).toBeDefined();
  if (pick === undefined || root === undefined) return;
  const outer = root.getBoundingClientRect();
  const box = pick.getBoundingClientRect();
  const slab = Number.parseFloat(getComputedStyle(pick).marginBottom);
  const above = box.top - outer.top;
  const below = outer.bottom - (box.bottom + slab);
  const at = `${where}: Pick for me ${box.top.toFixed(1)}-${(box.bottom + slab).toFixed(1)} in the banner ${outer.top.toFixed(1)}-${outer.bottom.toFixed(1)}`;
  expect(above, `${at}, room above`).toBeGreaterThanOrEqual(2);
  expect(below, `${at}, room below`).toBeGreaterThanOrEqual(2);
  expect(box.left - outer.left > 0 && outer.right - box.right > 0, `${at}, sideways`).toBe(true);
  if (even) expect(Math.abs(above - below), `${at}, even room`).toBeLessThanOrEqual(1);
  const reach = getComputedStyle(pick, '::before');
  const top = Number.parseFloat(reach.top);
  const bottom = Number.parseFloat(reach.bottom);
  expect(box.height - top - bottom, `${where}: Pick for me's tap target`).toBeGreaterThanOrEqual(
    REACH - SAME,
  );
}

/** The live banner's look (the seconds and bar; its last seconds): set by its own attributes. */
export async function checkLiveLooks(where: string): Promise<void> {
  const root = banner();
  if (root === undefined) return;
  const was = { clock: root.dataset['clock'], urgent: root.dataset['urgent'] };
  for (const urgent of ['false', 'true']) {
    root.dataset['clock'] = 'true';
    root.dataset['urgent'] = urgent;
    await frames(2);
    checkPickForMe(`${where}, live${urgent === 'true' ? ', last seconds' : ''}`, false);
  }
  root.dataset['clock'] = was.clock ?? 'false';
  root.dataset['urgent'] = was.urgent ?? 'false';
  await frames(2);
}

/** Every hint mark on top of its dimmed ball, at full strength, while the bot picks. */
export function checkMarksOnTop(where: string): void {
  expect(visible('.draft-pool')[0]?.dataset['turn'], `${where}: the bot's pick`).toBe('b');
  const marks = visible('.draft-pool .ball-tile:not([aria-disabled="true"]) .ball-tile-mark')
    .filter((mark) => mark.textContent !== '')
    .concat(visible('.draft-pool .ball-tile:not([aria-disabled="true"]) .ball-tile-vs'));
  expect(marks.length, `${where}: marks to read`).toBeGreaterThan(0);
  const dimmed = visible('.draft-pool .ball-tile-icon')[0];
  expect(dimmed && getComputedStyle(dimmed).filter, `${where}: the balls dimmed`).not.toBe('none');
  for (const mark of marks) {
    // In the window's middle: a hit test reads only what is on screen, never under the banner.
    mark.scrollIntoView({ block: 'center' });
    const box = mark.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    const name = `${where}: ${mark.closest<HTMLElement>('.ball-tile')?.dataset['ballId'] ?? '?'}'s ${mark.className}`;
    expect(
      hit === mark || mark.contains(hit),
      `${name} on top (hit ${String(hit?.className)})`,
    ).toBe(true);
    const style = getComputedStyle(mark);
    expect([style.filter, style.opacity], `${name} at full strength`).toStrictEqual(['none', '1']);
  }
}

/** The whole check at this project's size. */
export async function runDraftBannerFlow(): Promise<void> {
  await openDraft();
  await checkState('the draft, the player’s pick');
  checkUnscrolled('the draft, not scrolled');
  checkPickForMe('the player’s pick', true);
  await checkLiveLooks('the player’s pick');
  const scrolls = await checkScrolled('the draft, scrolled');
  checkPickForMe(scrolls ? 'the player’s pick, scrolled' : 'the player’s pick', true);
  await checkState('the draft, scrolled');
  // Take balls until the bot picks with picks of its own already (the marks are against them).
  window.scrollTo(0, 0);
  const marked = () =>
    visible('.draft-pool .ball-tile-mark').some((mark) => mark.textContent !== '');
  await until(
    () => {
      if (turn() === 'b') return marked();
      if (turn() !== 'a') return false;
      visible('.draft-pool .ball-tile:not([aria-disabled="true"])')[0]?.click();
      visible('.draft-step .screen-footer .hud-button-primary')[0]?.click();
      return turn() === 'b' && marked();
    },
    15_000,
    'the bot’s pick, with picks of its own',
    false,
  );
  await frames(2);
  checkMarksOnTop('the bot’s pick');
  await checkState('the bot’s pick');
  window.scrollTo(0, 0);
  expect(found).toStrictEqual([]);
}
