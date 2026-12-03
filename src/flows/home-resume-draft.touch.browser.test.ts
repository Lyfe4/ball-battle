// Home's Resume draft (feedback 1, 3A) at 375 x 812 with real taps: a draft against the bot left
// after a pick counts as held, as a series does. Home's Play says "Resume draft" with the draft's
// rules and carries on with it, the pick still made; New series forgets it and Play starts a fresh
// draft, after which home plays again.
import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { FORMATS_TAUGHT_STORAGE_KEY } from '../app/first-series.ts';
import { settle, tossed, until, visible } from './page-support.ts';
import { PICKING_KEY } from './picking-key.ts';
import { follow, onScreen, openAs } from './shell-routes-support.ts';

const DRAFT = '?mode=bo5&fmt=reveal&step=draft';
const one = (selector: string) => {
  const [only] = visible(selector);
  if (only === undefined) throw new Error(`No ${selector}`);
  return only;
};
const label = () => one('.home-play .home-play-label').textContent;
const meta = () => visible('.home-play .home-play-meta')[0]?.textContent;
const tile = (id: string) => one(`.draft-step .ball-tile[data-ball-id="${id}"]`);
const isTaken = (id: string) => tile(id).getAttribute('aria-disabled') === 'true';
const turn = () => visible('.draft-turn')[0]?.dataset['turn'];

async function home(): Promise<void> {
  await follow('');
  await onScreen('home');
}

/** Opens Play's draft and takes one ball; returns its id. */
async function pickOnce(): Promise<string> {
  await userEvent.click(one('.home-play'));
  await until(() => location.search === DRAFT, 5_000, 'Play’s draft', false);
  await tossed();
  await until(() => turn() === 'a', 10_000, 'the player’s pick', false);
  const free = visible('.draft-step .ball-tile').find(
    (node) => node.getAttribute('aria-disabled') !== 'true',
  );
  const id = free?.dataset['ballId'];
  if (free === undefined || id === undefined) throw new Error('No ball to take');
  await userEvent.click(free);
  await userEvent.click(one('.draft-step .screen-footer .hud-button-primary'));
  await until(() => isTaken(id), 5_000, 'the pick to be made', false);
  return id;
}

describe('home’s Resume draft', () => {
  it('carries on with a draft left after a pick, and New series forgets it', async () => {
    // Past this device's first draft, so its coach isn't up.
    localStorage.setItem(FORMATS_TAUGHT_STORAGE_KEY, 'draft');
    // Play drafts, as it does by default (the flows' setup picks blind).
    localStorage.removeItem(PICKING_KEY);
    await openAs({ online: false, accounts: false }, '');
    await onScreen('home');
    expect(label()).toBe('Play');
    expect(visible('.home-new-series')).toHaveLength(0);

    const picked = await pickOnce();
    await home();
    expect(label()).toBe('Resume draft');
    expect(meta()).toBe('Best of 5 · Reveal · Draft · vs Normal bot');
    expect(one('.home-play').getAttribute('aria-label')).toBe(
      'Resume draft: Best of 5, Reveal, Draft, against the Normal bot',
    );
    expect(visible('.home-new-series')).toHaveLength(1);

    // Resume: the same draft, the pick still made.
    await userEvent.click(one('.home-play'));
    await until(() => location.search === DRAFT, 5_000, 'the held draft', false);
    await settle();
    expect(isTaken(picked)).toBe(true);
    await home();

    // New series: the draft is forgotten and Play's draft starts fresh.
    await userEvent.click(one('.home-new-series'));
    await until(() => location.search === DRAFT, 5_000, 'a new draft', false);
    await tossed();
    expect(visible('.draft-step .ball-tile[aria-disabled="true"]').length).toBeLessThanOrEqual(1);
    await home();
    expect(label()).toBe('Play');
    expect(visible('.home-new-series')).toHaveLength(0);
  }, 60_000);
});
