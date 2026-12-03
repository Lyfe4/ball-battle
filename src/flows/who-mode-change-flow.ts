// Change on "Who do you want to play?" (ADR 0089 addendum of 2026-11-29) through the real page,
// signed in with friends, in a build that plays by turns: a friend's Challenge on Friends opens the
// sheet by turns (as Play's box last said), Robin picked; Change opens What to play over it, against
// a friend only; Live there redraws the rows' lines and the button in place, Robin still picked;
// Escape closes only What to play, focus back on Change. The Play tab's box says the new rules, and
// changes made from Play's own who sheet show in the box under it; the challenge sent is live.
// Checked for the one button system and axe with What to play open.
import { expect, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { check, linesOf, serious } from './a11y-flow.ts';
import { choiceFitProblems } from './choice-fit-support.ts';
import { controlProblems } from './controls-look-flow.ts';
import {
  boxSays,
  fakeServer,
  INBOX,
  KEYS,
  ME,
  openSheet,
  play,
  row,
  sendButton,
  sentPosts,
  sheet,
  waitingFor,
} from './friend-path-support.ts';
import { settle, until, visible } from './page-support.ts';
import { onScreen, openAs } from './shell-routes-support.ts';

export const MODE_CHANGE_TIMEOUT_MS = 40_000;

/** Change's What to play: the Play tab has its own, made first. */
const whatToPlay = () =>
  [...document.querySelectorAll<HTMLDialogElement>('dialog.play-sheet')].at(-1);
const change = () => {
  const found = visible('dialog.who-sheet .who-sheet-change')[0];
  if (found === undefined) throw new Error('No Change');
  return found;
};
const rules = () => visible('dialog.who-sheet .who-sheet-rules')[0]?.textContent;
const statusOf = (name: string) => row(name).querySelector('.friends-status')?.textContent;
const pickedNames = () =>
  [...(sheet()?.querySelectorAll('.who-row[aria-checked="true"] .friends-name') ?? [])].map(
    (node) => node.textContent,
  );
async function choose(words: string): Promise<void> {
  const buttons = whatToPlay()?.querySelectorAll<HTMLElement>('.segmented-button') ?? [];
  const found = [...buttons].find(
    (node) => node.querySelector('.segmented-text')?.textContent === words,
  );
  if (found === undefined) throw new Error(`No ${words} in What to play`);
  await userEvent.click(found);
}

/** Every finite animation done (a sheet sliding in): endless ones (a skeleton) are left. */
async function sheetStill(): Promise<void> {
  await settle();
  const finite = document
    .getAnimations()
    .filter((one) => Number.isFinite(one.effect?.getComputedTiming().endTime ?? Infinity));
  await Promise.all(finite.map((one) => one.finished.catch(() => undefined)));
}

/** The flow; `shot` takes a picture at its moments (a local check, never in CI). */
export async function modeChangeFlow(shot?: (name: string) => Promise<void>): Promise<void> {
  vi.stubEnv('VITE_TURNS', '1');
  for (const key of KEYS) localStorage.removeItem(key);
  for (const key of KEYS.slice(0, 3)) localStorage.setItem(key, '1');
  localStorage.setItem('ballbattle.playOpponent', 'friend');
  localStorage.setItem('ballbattle.friendTurns', 'true');
  localStorage.setItem('ballbattle.friendBestOf', '3');
  await openAs({ online: true, accounts: true }, '', {
    '/api/v1/me': ME,
    '/api/v1/me/inbox': INBOX,
  });
  const asked: string[] = [];
  fakeServer(asked);
  await onScreen('home');
  expect(boxSays()).toStrictEqual(['vs Friend', 'By turns · Best of 3 · Reveal']);

  // From a friend's Challenge on Friends: by turns, Robin picked.
  await userEvent.click(visible('.tab-bar-tab[data-tab="friends"]')[0] ?? play());
  await onScreen('friends');
  await until(() => visible('.friends-challenge').length > 0, 5_000, 'a Challenge', false);
  await userEvent.click(visible('.friends-challenge')[0] ?? play());
  await until(() => pickedNames().length === 1, 5_000, 'Robin picked', false);
  expect(rules()).toBe('By turns · Best of 3 · Reveal');
  expect(change().getAttribute('aria-label')).toBe('Change mode: by turns, Best of 3, Reveal');
  expect(sendButton().textContent).toBe('Play Robin by turns');
  expect(statusOf('Robin')).toBe('Online · by turns');

  // Change: What to play over it, against a friend only (no Against row, no level).
  await sheetStill();
  const before = sheet()?.querySelector('.sheet-body')?.getBoundingClientRect();
  await userEvent.click(change());
  await until(() => whatToPlay()?.open === true, 5_000, 'What to play', false);
  expect(sheet()?.open).toBe(true);
  expect(visible('dialog.play-sheet .play-sheet-against')).toHaveLength(0);
  expect(visible('dialog.play-sheet .play-sheet-level')).toHaveLength(0);
  expect(whatToPlay()?.contains(document.activeElement)).toBe(true);
  await choose('Live');
  await choose('Best of 5');
  await settle();
  await shot?.('after-what-to-play');
  const looks = whatToPlay();
  if (looks !== undefined) {
    expect(controlProblems('What to play from Change', looks)).toStrictEqual([]);
    // Every choice whole, its check clear of its name (play-sheet-fit-flow.ts).
    expect(choiceFitProblems(looks)).toStrictEqual([]);
  }
  const findings = serious(await check('What to play from Change', looks));
  expect(findings, linesOf(findings)).toStrictEqual([]);

  // Escape closes only What to play: the who sheet says the new rules, in place, Robin kept.
  await userEvent.keyboard('{Escape}');
  await until(() => whatToPlay()?.open === false, 2_000, 'What to play to close', false);
  expect(sheet()?.open).toBe(true);
  expect(document.activeElement).toBe(change());
  await sheetStill();
  expect(sheet()?.querySelector('.sheet-body')?.getBoundingClientRect().top).toBe(before?.top);
  expect(rules()).toBe('Live · Best of 5 · Reveal');
  expect(change().getAttribute('aria-label')).toBe('Change mode: live, Best of 5, Reveal');
  expect(pickedNames()).toStrictEqual(['Robin']);
  expect(statusOf('Robin')).toBe('Online · live');
  expect(statusOf('Jo')).toBe('Not online · by turns instead');
  expect(sendButton().textContent).toBe('Challenge Robin');
  await shot?.('after-who');
  const who = sheet();
  if (who !== null) expect(controlProblems('Who with Change', who)).toStrictEqual([]);
  const whoFindings = serious(await check('Who with Change', who ?? undefined));
  expect(whoFindings, linesOf(whoFindings)).toStrictEqual([]);
  expect(sentPosts(asked)).toStrictEqual([]);
  await userEvent.keyboard('{Escape}');
  await until(() => sheet()?.open === false, 2_000, 'the who sheet to close', false);

  // Saved as the Play tab saves it: its box says so.
  await userEvent.click(visible('.tab-bar-tab[data-tab="play"]')[0] ?? play());
  await onScreen('home');
  expect(boxSays()).toStrictEqual(['vs Friend', 'Live · Best of 5 · Reveal']);

  // From Play: Change to by turns and back; the box under it follows; the challenge sent is live.
  await openSheet();
  await userEvent.click(change());
  await until(() => whatToPlay()?.open === true, 5_000, 'What to play again', false);
  await choose('By turns');
  expect(rules()).toBe('By turns · Best of 5 · Reveal');
  expect(boxSays()).toStrictEqual(['vs Friend', 'By turns · Best of 5 · Reveal']);
  await choose('Live');
  await userEvent.keyboard('{Escape}');
  await until(() => whatToPlay()?.open === false, 2_000, 'What to play to close again', false);
  await userEvent.click(row('Robin'));
  await userEvent.click(sendButton());
  await waitingFor('Waiting for Robin');
  expect(sentPosts(asked)).toHaveLength(1);
  expect(sentPosts(asked)[0]).toContain('"friend":"f-1"');
  expect(sentPosts(asked)[0]).toContain('"live":true');
  expect(sentPosts(asked)[0]).toContain('"bestOf":5');
  for (const key of KEYS) localStorage.removeItem(key);
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
}
