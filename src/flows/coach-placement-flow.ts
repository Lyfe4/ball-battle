// Every coach of a device past its first series, where it sits (ADR 0090 addendum of 2026-12-04):
// "How Blind goes" at the tray or the balls, "How Showdown goes" at the pick rows and "How a draft
// goes" at your picks or the pool, each notch pointing into its target, over nothing the player
// needs, and nothing moving as the lineup's and the draft's coach settle. The sizes the first visit
// and the draft flows don't play (first-visit-flow.ts and draft-flow.ts check the rest, and the
// first series' own coaches, which share these placements).
import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { FIRST_SERIES_STORAGE_KEY } from '../app/first-series.ts';
import { SPEED_STORAGE_KEY } from '../app/speed.ts';
import { READY_CARD_STORAGE_KEY, TIPS_STORAGE_KEY } from '../app/tips.ts';
import {
  AROUND_LINEUP_COACH,
  checkDraftCoach,
  checkLineupCoach,
  checkPickCoach,
  placesOf,
} from './coach-support.ts';
import { button, settle, tossed, until, visible } from './page-support.ts';
import { follow, openAs } from './shell-routes-support.ts';

const click = (target: Element) => userEvent.click(target, { timeout: 10_000 });
const titleOf = (coach: string) => visible(`${coach} .coach-title`)[0]?.textContent;

/** Fills the lineup a ball at a time, in the grid's order. */
async function fill(): Promise<void> {
  for (const tile of visible('.lineup-step .ball-tile')) {
    if (visible('.lineup-step .lineup-tray-empty').length === 0) return;
    if (tile.getAttribute('aria-pressed') !== 'true') await click(tile);
  }
}

export async function runCoachPlacementFlow(): Promise<void> {
  localStorage.setItem(FIRST_SERIES_STORAGE_KEY, 'graduated');
  localStorage.setItem(SPEED_STORAGE_KEY, '2');
  localStorage.setItem(READY_CARD_STORAGE_KEY, 'off');
  localStorage.setItem(TIPS_STORAGE_KEY, 'off');
  await openAs({ online: false, accounts: false }, '?mode=bo5&fmt=blind&step=lineup');
  await until(() => titleOf('.lineup-guide') === 'How Blind goes', 5_000, 'Blind’s box');
  // Measured in the game's font: one arriving between two measures would move the lines.
  await document.fonts.load('1em "Bricolage Grotesque"');
  await settle();
  checkLineupCoach('the first Blind lineup');
  const around = placesOf(AROUND_LINEUP_COACH);
  await fill();
  expect(placesOf(AROUND_LINEUP_COACH), 'Blind’s box settles; nothing moves').toStrictEqual(around);

  await follow('?mode=bo5&fmt=showdown&step=lineup');
  await fill();
  await click(button('Reveal lineups'));
  await until(() => titleOf('.answer-guide') === 'How Showdown goes', 5_000, 'Showdown’s box');
  await tossed();
  checkPickCoach('the first Showdown pick', '.answer-guide', '.answer-step');

  await follow('?mode=bo5&fmt=reveal&step=draft');
  await until(() => titleOf('.draft-guide') === 'How a draft goes', 5_000, 'the draft’s box');
  await until(() => visible('.draft-pool > .coin-toss').length === 0, 8_000, 'the toss to end');
  checkDraftCoach('the first draft');
}
