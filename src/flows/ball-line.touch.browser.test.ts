// The chosen ball's line (feedback 1, 1D) at 375 x 812 with real taps: under the lineup's tray, a
// tap on a ball says its name, its one-liner and "About the <ball> ›" in room kept from the first
// frame (every ball's line fits it, and nothing under it moves); the link opens the ball's page,
// and Back returns to the lineup as it was left. The draft's line: the same, Back to the held draft.
import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { FORMATS_TAUGHT_STORAGE_KEY } from '../app/first-series.ts';
import { BALLS } from '../sim/balls/index.ts';
import { aboutLabel, BALL_LINE_EMPTY } from '../ui/series/ball-line-text.ts';
import { back, settle, tossed, until, visible } from './page-support.ts';
import { openAs } from './shell-routes-support.ts';

const line = () => visible('.ball-line')[0];
const tile = (name: string) => {
  const found = visible('.ball-tile').find((node) => node.textContent.includes(name));
  if (found === undefined) throw new Error(`No tile for ${name}`);
  return found;
};
const top = (selector: string) => visible(selector)[0]?.getBoundingClientRect().top;
const tray = () => visible('.lineup-tray-name').map((node) => node.textContent);

describe('the chosen ball’s line', () => {
  it('says what the ball just chosen does, in room kept for it, and links to its page', async () => {
    // Past this device's first draft, so its coach (which the line waits behind) isn't up.
    localStorage.setItem(FORMATS_TAUGHT_STORAGE_KEY, 'draft');
    await openAs({ online: false, accounts: false }, '?mode=bo3&fmt=reveal&step=lineup');
    await until(() => line() !== undefined, 5_000, 'the lineup’s line', false);
    await document.fonts.load('1em "Bricolage Grotesque"');
    expect(line()?.textContent).toBe(BALL_LINE_EMPTY);
    const room = line()?.getBoundingClientRect().height ?? 0;
    const gridTop = top('.lineup-step .ball-grid');

    // Every ball's line fits the room kept for it: a tap changes words, never the layout.
    const grown: string[] = [];
    for (const ball of BALLS) {
      tile(ball.name).click();
      await settle();
      expect(line()?.textContent, ball.id).toBe(
        `${ball.name}: ${ball.description}${aboutLabel(ball)}`,
      );
      if ((line()?.getBoundingClientRect().height ?? 0) > room + 0.5) grown.push(ball.id);
      if (top('.lineup-step .ball-grid') !== gridTop) grown.push(`${ball.id} moved the grid`);
      tile(ball.name).click();
      await settle();
    }
    expect(grown).toStrictEqual([]);

    // A real tap, then its page and Back: the lineup as it was, its line too.
    await userEvent.click(tile('Storm'));
    await userEvent.click(tile('Frost'));
    await settle();
    const link = line()?.querySelector('a');
    expect(link?.getAttribute('href')).toBe('/?view=manual&ball=frost');
    if (link === undefined || link === null) throw new Error('No link');
    // A plain click: the chevron's CSS alt text keeps Playwright from finding the link by name.
    link.click();
    await until(
      () => location.search === '?view=manual&ball=frost',
      5_000,
      'the Frost’s page',
      false,
    );
    await back();
    expect(location.search).toBe('?mode=bo3&fmt=reveal&step=lineup');
    expect(tray().slice(0, 2)).toStrictEqual(['Storm', 'Frost']);
    expect(line()?.textContent.startsWith('Frost: ')).toBe(true);
  }, 60_000);

  it('says it in the draft too, and Back from the page returns to the held draft', async () => {
    history.pushState(null, '', '?mode=bo3&fmt=reveal&step=draft');
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    await until(() => visible('.draft-step .ball-line').length > 0, 5_000, 'the draft', false);
    await tossed();
    const poolTop = top('.draft-pool');
    const free = visible('.draft-step .ball-tile').find(
      (node) => node.getAttribute('aria-disabled') !== 'true',
    );
    if (free === undefined) throw new Error('No ball to choose');
    await userEvent.click(free);
    await settle();
    expect(top('.draft-pool')).toBe(poolTop);
    const text = visible('.draft-step .ball-line')[0]?.textContent ?? '';
    const chosen = BALLS.find((ball) => text.startsWith(`${ball.name}: `));
    expect(chosen?.description === undefined ? '' : text).toContain(chosen?.description ?? '?');
    const link = visible('.draft-step .ball-line a')[0];
    if (link === undefined || chosen === undefined) throw new Error('No link');
    link.click();
    await until(
      () => location.search === `?view=manual&ball=${chosen.id}`,
      5_000,
      'its page',
      false,
    );
    await back();
    expect(location.search).toBe('?mode=bo3&fmt=reveal&step=draft');
    await until(() => visible('.draft-step').length > 0, 5_000, 'the draft again', false);
    expect(visible('.draft-step .ball-line')[0]?.textContent.startsWith(`${chosen.name}: `)).toBe(
      true,
    );
  }, 60_000);
});
