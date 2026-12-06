// The phone arena (ADR 0039), through the real page on a touch phone: run at 375 x 812, 390 x 844
// and 390 x 664 (what Safari leaves of a 390 x 844 iPhone with its toolbars shown). In every state
// with a court, the court is as wide as the screen allows; mid-fight the court, both health bars and
// the speed control are on screen without scrolling; and opening something mid-fight (the legend,
// the full track) scrolls the page rather than squeezing the court.
import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import page from '../../index.html?raw';
import { BOT_LEVEL_STORAGE_KEY } from '../app/bot-level.ts';
import { SPEED_STORAGE_KEY } from '../app/speed.ts';
import { READY_CARD_STORAGE_KEY, READY_SEEN_STORAGE_KEY, TIPS_STORAGE_KEY } from '../app/tips.ts';
import { atRest, button, frames, settle, tossed, until, visible } from './page-support.ts';
import { PICK, pickBall, pickWith } from './pick-support.ts';

const click = (target: Element) => userEvent.click(target, { timeout: 10_000 });
const phase = () => document.querySelector<HTMLElement>('#series')?.dataset['phase'];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Opens a link inside the page, as a Back or Forward to it would. */
async function open(search: string): Promise<void> {
  const entry: unknown = history.state;
  history.pushState(entry, '', `${location.pathname}${search}`);
  window.dispatchEvent(new PopStateEvent('popstate', { state: entry }));
  await settle();
}

/** The width a court can have: the stage's, less its gutters. */
function availableWidth(): number {
  const stage = document.getElementById('stage');
  if (stage === null) throw new Error('No stage');
  const style = getComputedStyle(stage);
  return stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
}

/**
 * Whether the fight being checked is still on. A slow, loaded browser can see a round end in the
 * middle of a check, and then the court rightly makes way: a measurement taken after that is not
 * counted rather than failed (ADR 0039). At least one fight must be checked in full.
 */
let fighting: () => boolean = () => true;
let foughtChecks = 0;

/**
 * The court, once laid out, within 2 px of its full width. It is sized by a ResizeObserver a frame
 * after a change, so it is measured once real frames have passed and it holds still across them,
 * not after a fixed time a loaded browser may spend drawing nothing.
 */
async function checkCourt(where: string): Promise<void> {
  await wait(300);
  await frames(2);
  const courtBox = () => document.getElementById('arena')?.getBoundingClientRect();
  await atRest(() => `${String(courtBox()?.width)} of ${String(availableWidth())}`);
  const court = courtBox();
  if (court === undefined) throw new Error('No court');
  const full = availableWidth();
  if (!fighting()) return;
  expect(
    { where, court: Math.abs(court.width - full) <= 2 },
    `${String(court.width)} of ${String(full)}`,
  ).toStrictEqual({
    where,
    court: true,
  });
}

/** Mid-fight: the court, both health bars and the speed control fit on screen, unscrolled, no bar. */
function checkFits(where: string): void {
  const parts = [
    document.getElementById('arena'),
    ...visible('.hud-ball'),
    visible('#hud-speed')[0],
  ];
  const shown = parts.filter((part) => part !== null && part !== undefined).length;
  const outside = parts
    .map((part) => part?.getBoundingClientRect())
    .filter((box) => box !== undefined && (box.top < 0 || box.bottom > window.innerHeight));
  // Every part is counted only while the fight is on: once a round ends, the speed control and
  // the health bars rightly make way, and a slow browser can get there mid-check.
  if (!fighting()) return;
  expect(shown, where).toBe(4);
  // A fight takes the phone: no tab bar under the court (ADR 0039, 0087).
  const bar = visible('nav.tab-bar').filter((node) => node.getClientRects().length > 0);
  expect(bar, `${where}: no tab bar in a fight`).toHaveLength(0);
  expect({ where, outside: outside.length, scrollY: window.scrollY }).toStrictEqual({
    where,
    outside: 0,
    scrollY: 0,
  });
}

/** A round being fought: court full width and everything that matters on screen. */
async function checkFight(where: string): Promise<void> {
  visible('#hud-speed [aria-label="1 times speed"]')[0]?.click();
  await click(button('Fight!'));
  await wait(400);
  await checkCourt(where);
  checkFits(where);
}

/** A fight's checks: the fight itself and, in a series, the legend and the track opened. */
async function checkWholeFight(where: string, series: boolean): Promise<void> {
  await checkFight(where);
  if (series) {
    await checkOpened(`${where} legend`, () => visible('#series .symbol-legend-toggle')[0]);
    await checkOpened(`${where} track`, () => visible('#series .series-bar-score')[0]);
  }
  if (fighting()) foughtChecks += 1;
  // Checked: the rest of the fight at 2x, so a long one can't outlast the wait in a slow browser.
  visible('#hud-speed [aria-label="2 times speed"]')[0]?.click();
}

/** Opens `toggle` mid-fight: the court keeps its size; closed again, everything fits again. */
async function checkOpened(where: string, find: () => HTMLElement | undefined): Promise<void> {
  if (!fighting()) return;
  const toggle = find();
  expect(toggle, where).toBeTruthy();
  if (toggle === undefined) return;
  await click(toggle);
  await settle();
  await checkCourt(`${where} open`);
  if (!fighting()) return;
  await click(toggle);
  await settle();
  window.scrollTo(0, 0);
  checkFits(`${where} closed`);
}

export async function runPhoneArenaFlow(): Promise<void> {
  window.localStorage.setItem(BOT_LEVEL_STORAGE_KEY, 'hard');
  // Normal speed, so a fight outlasts its checks even in a slow, loaded browser.
  window.localStorage.setItem(SPEED_STORAGE_KEY, '1');
  foughtChecks = 0;
  for (const key of [READY_SEEN_STORAGE_KEY, READY_CARD_STORAGE_KEY, TIPS_STORAGE_KEY]) {
    window.localStorage.removeItem(key);
  }
  const body = new DOMParser().parseFromString(page, 'text/html').body;
  document.body.replaceChildren(...body.children);
  const start = new URL(location.href);
  start.search = '?mode=bo3&fmt=showdown&step=lineup&la=storm,venom,quake';
  history.replaceState(null, '', start);
  await import('../main.ts');
  await settle();
  // The lineup is a task (ADR 0087 addendum of 2026-11-26): on a PC it keeps the rail, but a phone
  // held upright shows no bar by it, as by a fight (ADR 0039), so the tray and grid keep the room.
  expect(
    visible('nav.tab-bar').filter((node) => node.getClientRects().length > 0),
    'no bar by the lineup',
  ).toStrictEqual([]);

  // A Showdown on Hard, as the bug was found: the ready moment and rounds 1 and 2 mid-fight.
  button('Reveal lineups').click();
  await settle();
  await tossed();
  pickBall(visible(`.answer-step ${PICK}`)[0]);
  for (let round = 1; round <= 2; round += 1) {
    const where = `series round ${String(round)}`;
    await until(() => visible('.ready-card').length === 1, 10_000, 'the ready card', false);
    fighting = () => true;
    await checkCourt(`${where} ready`);
    fighting = () => phase() === 'playing';
    await checkWholeFight(where, true);
    await until(() => phase() !== 'playing', 150_000, 'the round to end');
    await settle();
    if (phase() === 'finished') break;
    const pick = visible(`#series ${PICK}`)[0];
    if (pick !== undefined) await pickWith(click, pick);
    else await click(button(visible('#series .hud-button-primary')[0]?.textContent ?? ''));
  }

  // Free play: a new pairing's ready card, the fight and the result. Every series round has one of
  // the player's balls (Storm, Venom, Quake) in it, so Frost vs Titan is always new here.
  await open('?view=pick&a=frost&b=titan');
  await click(button('Start match'));
  await until(() => visible('.ready-card').length === 1, 10_000, 'the ready card', false);
  fighting = () => true;
  await checkCourt('Free play ready');
  fighting = () => visible('.match-story').length === 0;
  await checkWholeFight('Free play', false);
  await until(
    () => visible('.match-story').length === 1,
    150_000,
    'How it was won after the match',
  );
  await settle();
  fighting = () => true;
  await checkCourt('Free play result');
  expect(foughtChecks).toBeGreaterThan(0);
}
