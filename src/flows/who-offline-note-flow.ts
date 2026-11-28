// The line that says why Live became by turns, on "Who do you want to play?" (ADR 0089 addendum of
// 2026-11-29), through the real page signed in with friends, in a build that plays by turns: Live
// chosen and Jo (not online) picked, the line above the button says so and the button is by turns;
// Robin (online) picked, it fades and the button is live; By turns chosen, nothing to say. The line's room is kept whatever the rules, so the sheet's head never moves as a pick or the
// rules change (a desktop's centred panel moved 8.5 px when it grew); checked for the button
// system and axe.
import { expect, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { check, linesOf, serious } from './a11y-flow.ts';
import { controlProblems } from './controls-look-flow.ts';
import {
  boxSays,
  fakeServer,
  INBOX,
  KEYS,
  ME,
  openSheet,
  row,
  sendButton,
  sheet,
} from './friend-path-support.ts';
import { settle, until, visible } from './page-support.ts';
import { onScreen, openAs } from './shell-routes-support.ts';

export const OFFLINE_NOTE_TIMEOUT_MS = 30_000;

const note = () => sheet()?.querySelector<HTMLElement>('.who-sheet-note');
const noteText = () => note()?.querySelector<HTMLElement>('.who-sheet-note-text');
const titleTop = () => sheet()?.querySelector('.sheet-title')?.getBoundingClientRect().top;
/** Every finite animation and transition done: the line's height eased in or out. */
async function still(): Promise<void> {
  await settle();
  const finite = document
    .getAnimations()
    .filter((one) => Number.isFinite(one.effect?.getComputedTiming().endTime ?? Infinity));
  await Promise.all(finite.map((one) => one.finished.catch(() => undefined)));
}

/** The flow; `shot` takes a picture with the line open (a local check, never in CI). */
export async function offlineNoteFlow(shot?: (name: string) => Promise<void>): Promise<void> {
  vi.stubEnv('VITE_TURNS', '1');
  for (const key of KEYS) localStorage.removeItem(key);
  for (const key of KEYS.slice(0, 3)) localStorage.setItem(key, '1');
  localStorage.setItem('ballbattle.playOpponent', 'friend');
  await openAs({ online: true, accounts: true }, '', {
    '/api/v1/me': ME,
    '/api/v1/me/inbox': INBOX,
  });
  fakeServer([]);
  await onScreen('home');
  expect(boxSays()).toStrictEqual(['vs Friend', 'Live · Best of 5 · Reveal']);
  await openSheet();
  await still();
  const top = titleTop();
  // Live chosen: the line's room is kept, empty, so a pick never moves the sheet.
  const room = note()?.getBoundingClientRect().height;
  expect(room).toBeGreaterThan(0);
  expect(note()?.hasAttribute('data-open')).toBe(false);

  // Live, Jo not online: the line says why it's by turns, read with the button.
  await userEvent.click(row('Jo'));
  await still();
  expect(note()?.hasAttribute('data-open')).toBe(true);
  expect(noteText()?.textContent).toBe(
    'Jo isn’t online, so this one’s by turns. It waits for them.',
  );
  expect(sendButton().textContent).toBe('Play Jo by turns');
  expect(sendButton().getAttribute('aria-describedby')).toBe('who-sheet-note');
  expect(document.getElementById('who-sheet-note')?.textContent).toBe(noteText()?.textContent);
  // One line, at either size.
  const size = Number.parseFloat(getComputedStyle(noteText() ?? document.body).fontSize);
  expect(noteText()?.getBoundingClientRect().height).toBeLessThan(size * 2);
  // Shown in its room: nothing moved.
  expect(note()?.getBoundingClientRect().height).toBe(room);
  expect(titleTop()).toBe(top);
  await shot?.('note');
  const opened = sheet();
  if (opened !== null) expect(controlProblems('Who with the line', opened)).toStrictEqual([]);
  const findings = serious(await check('Who with the line', opened ?? undefined));
  expect(findings, linesOf(findings)).toStrictEqual([]);

  // Robin, online: live, nothing to say; the line closes in place.
  await userEvent.click(row('Robin'));
  await still();
  expect(note()?.hasAttribute('data-open')).toBe(false);
  expect(note()?.getBoundingClientRect().height).toBe(room);
  expect(sendButton().textContent).toBe('Challenge Robin');
  expect(sendButton().hasAttribute('aria-describedby')).toBe(false);
  expect(titleTop()).toBe(top);

  // By turns chosen: Jo by turns is what was asked, so nothing is said.
  await userEvent.click(row('Jo'));
  await userEvent.click(visible('dialog.who-sheet .who-sheet-change')[0] ?? sendButton());
  const whatToPlay = [...document.querySelectorAll<HTMLDialogElement>('dialog.play-sheet')].at(-1);
  await until(() => whatToPlay?.open === true, 5_000, 'What to play', false);
  const turns = [...(whatToPlay?.querySelectorAll<HTMLElement>('.segmented-button') ?? [])].find(
    (node) => node.querySelector('.segmented-text')?.textContent === 'By turns',
  );
  await userEvent.click(turns ?? sendButton());
  await userEvent.keyboard('{Escape}');
  await until(() => whatToPlay?.open === false, 2_000, 'What to play to close', false);
  await still();
  expect(note()?.hasAttribute('data-open')).toBe(false);
  expect(note()?.getBoundingClientRect().height).toBe(room);
  expect(titleTop()).toBe(top);
  expect(sendButton().textContent).toBe('Play Jo by turns');
  await userEvent.keyboard('{Escape}');
  await until(() => sheet()?.open === false, 2_000, 'the sheet to close', false);
  for (const key of KEYS) localStorage.removeItem(key);
  localStorage.removeItem('ballbattle.friendTurns');
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
}
