// The round screens in the one frame (ADR 0087 addendum of 2026-12-07): round 1's pick against the
// bot and round 2's (the series panel, as every live round's) have the header row of every screen
// where nothing fights: the lead slot (Back to the lineup in round 1, empty after), "Round N", the
// ? and the gear, last. Both are the fight's shell (no rail): on a phone held upright their parts sit
// on the pixels of every screen (the lineup's here), sideways on each other's; on a desktop round 2's
// row tops the panel beside the court, so only its parts' order is checked there.
// Under the row the score line, the round not said again; one ? and one gear on each screen, and in
// the fight the bar's own row holds them (no header row: the court keeps the screen).
import { expect } from 'vitest';
import { FIRST_SERIES_STORAGE_KEY } from '../app/first-series.ts';
import { SPEED_STORAGE_KEY } from '../app/speed.ts';
import { READY_CARD_STORAGE_KEY, TIPS_STORAGE_KEY } from '../app/tips.ts';
import { expectSameBox, headerAnchors, near } from './frame-anchors-flow.ts';
import { button, settle, tossed, until, visible } from './page-support.ts';
import { PICK, pickBall } from './pick-support.ts';
import { openAs } from './shell-routes-support.ts';

const drawn = (selector: string) =>
  visible(selector).filter((node) => node.getClientRects().length > 0);
const phase = () => document.querySelector<HTMLElement>('#series')?.dataset['phase'];
const upright = () => !matchMedia('(min-aspect-ratio: 5/4)').matches;
const desktop = () => matchMedia('(min-width: 64rem) and (min-aspect-ratio: 5/4)').matches;

/** One ? and one gear drawn, and the header row's title, on the screen shown. */
function tools(where: string, title: string | undefined): void {
  expect(drawn('.symbol-legend-toggle'), `${where}: one ?`).toHaveLength(1);
  expect(drawn('.settings-toggle'), `${where}: one gear`).toHaveLength(1);
  const head = drawn('.screen-header .screen-title')[0]?.textContent;
  expect(head, `${where}: the header row's title`).toBe(title);
}

export async function checkRoundAnchors(): Promise<void> {
  localStorage.setItem(FIRST_SERIES_STORAGE_KEY, 'graduated');
  localStorage.setItem(SPEED_STORAGE_KEY, '2');
  localStorage.setItem(READY_CARD_STORAGE_KEY, 'off');
  localStorage.setItem(TIPS_STORAGE_KEY, 'off');
  await openAs(
    { online: false, accounts: false },
    '?mode=bo3&fmt=reveal&step=lineup&la=storm,venom,quake',
  );
  await until(() => drawn('.lineup-step .screen-header').length > 0, 5_000, 'the lineup', false);
  await document.fonts.load('700 1em "Bricolage Grotesque"');
  await settle();
  const lineup = headerAnchors('the lineup');

  button('Reveal lineups').click();
  await until(() => visible(`.answer-step ${PICK}`).length > 0, 10_000, 'round 1’s pick', false);
  await tossed();
  await settle();
  const first = headerAnchors('round 1’s pick');
  tools('round 1’s pick', 'Round 1');
  expect(drawn('.answer-step .screen-back')).toHaveLength(1);
  expect(drawn('.answer-step .series-bar-score-round'), 'round 1: said once').toHaveLength(0);
  if (upright()) {
    expectSameBox(first.lead, lineup.lead, 'round 1: the lead slot');
    near(first.title.left, lineup.title.left, 'round 1: the title’s left');
    near(first.title.top, lineup.title.top, 'round 1: the title’s top');
    expectSameBox(first.gear, lineup.gear, 'round 1: the gear');
  }

  pickBall(visible(`.answer-step ${PICK}`)[0]);
  await until(() => visible('.ready-card').length === 1, 10_000, 'the ready card', false);
  button('Fight!').click();
  await until(() => phase() === 'playing', 20_000, 'the fight', false);
  await settle();
  tools('the fight', undefined);
  await until(() => phase() === 'between', 90_000, 'round 1 to end', false);
  await until(() => visible(`#series ${PICK}`).length > 0, 20_000, 'round 2’s pick', false);
  window.scrollTo(0, 0);
  await settle();
  const second = headerAnchors('round 2’s pick');
  tools('round 2’s pick', 'Round 2');
  expect(drawn('#series .screen-back'), 'round 2: no Back').toHaveLength(0);
  expect(drawn('#series .series-bar-score-round'), 'round 2: said once').toHaveLength(0);
  if (desktop()) return;
  expectSameBox(second.lead, first.lead, 'round 2: the lead slot');
  near(second.title.left, first.title.left, 'round 2: the title’s left');
  near(second.title.top, first.title.top, 'round 2: the title’s top');
  expectSameBox(second.gear, first.gear, 'round 2: the gear');
}
