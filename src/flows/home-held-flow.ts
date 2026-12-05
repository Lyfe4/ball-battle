// Home with a draft held while the device is back at its guided first series (ADR 0090, 0101's
// Resume draft): "Show all tips again" here, or taken from another device by the progress sync
// (ADR 0102, a newer generation), puts the device back before its first series, but a draft left
// under way is still held. Home then shows the normal held state (Resume draft, New series laid out
// as everywhere else), never the guided pitch or its skip; a reload keeps it so. The guided first
// series begins only once nothing is held: after New series, Play's next start is it.
// Through the real page in a frame (reload-support.ts), so the reload is a real one.
import { expect } from 'vitest';
import { FORMATS_TAUGHT_STORAGE_KEY } from '../app/first-series.ts';
import { FIRST_VISIT } from '../ui/first-series-text.ts';
import { settle } from './page-support.ts';
import { PICKING_KEY } from './picking-key.ts';
import {
  backIn,
  openFramed,
  reload,
  shown,
  tossedIn,
  type Framed,
  waitFor,
} from './reload-support.ts';

const DRAFT = '?mode=bo5&fmt=reveal&step=draft';

function one(framed: Framed, selector: string): HTMLElement {
  const [only, ...more] = shown(framed, selector);
  if (only === undefined || more.length > 0) throw new Error(`Not one ${selector}`);
  return only;
}

async function press(framed: Framed, selector: string): Promise<void> {
  one(framed, selector).click();
  await settle();
}

const search = (framed: Framed) => framed.win().location.search;

/** Opens Play's draft from home and takes one ball, then goes Back home with the draft held. */
async function holdDraft(framed: Framed): Promise<void> {
  await press(framed, '.home-play');
  await waitFor(framed, () => search(framed) === DRAFT, 5_000, 'Play’s draft');
  await tossedIn(framed);
  const turn = () => shown(framed, '.draft-turn')[0]?.dataset['turn'];
  await waitFor(framed, () => turn() === 'a', 10_000, 'the player’s pick');
  const free = shown(framed, '.draft-step .ball-tile').find(
    (node) => node.getAttribute('aria-disabled') !== 'true',
  );
  if (free === undefined) throw new Error('No ball to take');
  free.click();
  await settle();
  await press(framed, '.draft-step .screen-footer .hud-button-primary');
  await waitFor(
    framed,
    () => free.getAttribute('aria-disabled') === 'true',
    5_000,
    'the pick to be made',
  );
  await backIn(framed);
  await waitFor(framed, () => search(framed) === '', 5_000, 'home');
}

/** "Show all tips again" from home's gear, then the menu closed. */
async function showAllTipsAgain(framed: Framed): Promise<void> {
  // The menu's panel is a chunk the page asks for as it starts (settings-panel.ts).
  await press(framed, '.settings-toggle');
  await waitFor(framed, () => shown(framed, '.settings-again').length === 1, 10_000, 'settings');
  await press(framed, '.settings-again');
  await press(framed, '.settings-toggle');
  await waitFor(framed, () => shown(framed, '.settings-again').length === 0, 5_000, 'it closed');
}

/** Distinct lines `node`'s text is laid out on. */
function linesOf(framed: Framed, node: HTMLElement): number {
  const range = framed.doc().createRange();
  range.selectNodeContents(node);
  return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
}

/** Home as it is with a draft held: Resume, New series beside it on one line, no first visit. */
function expectHeldHome(framed: Framed, what: string): void {
  const play = one(framed, '.home-play');
  expect(play.querySelector('.home-play-label')?.textContent, what).toBe('Resume draft');
  expect(play.querySelector('.home-play-meta')?.textContent, what).toBe(
    'Best of 5 · Reveal · Draft · vs Normal bot',
  );
  const links = shown(framed, '.home-more .home-link').map((node) => node.textContent);
  expect(links, `${what}: no skip`).not.toContain(FIRST_VISIT.skip);
  expect(shown(framed, '.home-demo-line')[0]?.textContent, `${what}: no pitch`).not.toBe(
    FIRST_VISIT.pitch,
  );
  // The box over Play says its rules, as in every held state.
  expect(shown(framed, '.home-play-row .play-box'), `${what}: the box`).toHaveLength(1);
  const fresh = one(framed, '.home-new-series');
  expect(linesOf(framed, fresh), `${what}: New series on one line`).toBe(1);
  const box = fresh.getBoundingClientRect();
  expect(box.left, `${what}: New series on screen`).toBeGreaterThanOrEqual(0);
  expect(box.right, `${what}: New series on screen`).toBeLessThanOrEqual(
    framed.doc().documentElement.clientWidth,
  );
}

export async function runHomeHeldFlow(): Promise<void> {
  // Past this device's first draft, so its coach isn't up; Play drafts, as it does by default.
  localStorage.setItem(FORMATS_TAUGHT_STORAGE_KEY, 'draft');
  localStorage.removeItem(PICKING_KEY);
  const framed = await openFramed('');
  await holdDraft(framed);
  expectHeldHome(framed, 'a draft held');

  await showAllTipsAgain(framed);
  expectHeldHome(framed, 'after Show all tips again');

  // A reload (or a device the sync put back before its first series) is the same.
  await reload(framed);
  expectHeldHome(framed, 'after a reload');

  // Nothing held: now the guided first series is Play's, and New series started it.
  await press(framed, '.home-new-series');
  await waitFor(
    framed,
    () => new URLSearchParams(search(framed)).get('step') === 'lineup',
    5_000,
    'the first series’ lineup',
  );
  expect(new URLSearchParams(search(framed)).get('mode')).toBe('bo3');
  await backIn(framed);
  await waitFor(framed, () => search(framed) === '', 5_000, 'home');
  const links = shown(framed, '.home-more .home-link').map((node) => node.textContent);
  expect(links, 'the guided home once nothing is held').toContain(FIRST_VISIT.skip);
  expect(shown(framed, '.home-new-series')).toHaveLength(0);
}
