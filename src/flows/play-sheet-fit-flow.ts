// "What to play" shows every choice whole (ADR 0081 addendum), in the build with vs Friend on: each
// choice tapped in turn, against the bot and then a friend, and after every tap no name is clipped
// or past its padding and the chosen check sits clear of its name (choice-fit-support.ts). Beside
// and on a desktop the two columns share one top line: who's first buttons on the format's. A third
// column (2026-11-29, when Picking came) cut "Showdown" and set checks over names at 1920 x 1080.
import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { choiceFitProblems, groupTops } from './choice-fit-support.ts';
import { settle, visible } from './page-support.ts';
import { openSheet } from './play-sheet-support.ts';
import { onScreen, openAs } from './shell-routes-support.ts';

export const SHEET_FIT_TIMEOUT_MS = 60_000;

/** modes.ts's key, spelled out: importing it would read the build's switches before `openAs`. */
const PLAY_OPPONENT_STORAGE_KEY = 'ballbattle.playOpponent';

const groupsOf = (sheet: HTMLElement) =>
  [...sheet.querySelectorAll<HTMLElement>('.play-sheet-group')].filter(
    (group) => group.closest('[hidden]') === null,
  );
const labelOf = (group: HTMLElement) => group.querySelector('.segmented-label')?.textContent ?? '';

/** Every visible choice's problems in `sheet`, and, two columns, whether their tops differ. */
function problemsIn(sheet: HTMLElement, after: string, beside: boolean): string[] {
  const problems = choiceFitProblems(sheet).map((problem) => `after ${after}: ${problem}`);
  if (beside) {
    const tops = groupTops(sheet);
    const firsts = [...sheet.querySelectorAll<HTMLElement>('.play-sheet-column')].map((column) =>
      labelOf(groupsOf(column)[0] ?? column),
    );
    const [who, rules] = firsts.map((label) => tops[label]);
    if (who === undefined || rules === undefined || Math.abs(who - rules) > 0.5) {
      problems.push(
        `after ${after}: ${firsts.join(' and ')} not on one line (${JSON.stringify(tops)})`,
      );
    }
  }
  return problems;
}

/** Taps every choice of every group, against `opponent`'s rules; the problems after each tap. */
async function tapEach(sheet: HTMLElement, opponent: string, beside: boolean): Promise<string[]> {
  const problems: string[] = [];
  const opponentButton = visible('dialog.play-sheet .play-sheet-against .segmented-button').find(
    (button) => button.querySelector('.segmented-text')?.textContent === opponent,
  );
  if (opponentButton === undefined) throw new Error(`No ${opponent}`);
  await userEvent.click(opponentButton);
  await settle();
  problems.push(...problemsIn(sheet, opponent, beside));
  // By label, read afresh: a format hides or shows Picking and the level.
  for (const label of groupsOf(sheet).map(labelOf)) {
    if (label === 'Against') continue;
    const group = groupsOf(sheet).find((one) => labelOf(one) === label);
    const names = [...(group?.querySelectorAll('.segmented-text') ?? [])].map(
      (text) => text.firstChild?.textContent ?? '',
    );
    for (const name of [...names, names[0]]) {
      const now = groupsOf(sheet).find((one) => labelOf(one) === label);
      const button = [...(now?.querySelectorAll<HTMLElement>('.segmented-button') ?? [])].find(
        (one) => one.querySelector('.segmented-text')?.firstChild?.textContent === name,
      );
      if (button === undefined) continue;
      await userEvent.click(button);
      await settle();
      problems.push(...problemsIn(sheet, `${opponent}, ${name}`, beside));
    }
  }
  return problems;
}

/** The flow at this project's size; `beside` where the sheet is a panel of two columns. */
export async function sheetFitFlow(): Promise<void> {
  localStorage.removeItem(PLAY_OPPONENT_STORAGE_KEY);
  await openAs({ online: true, accounts: false }, '');
  await onScreen('home');
  const sheet = await openSheet();
  const beside = matchMedia('(min-aspect-ratio: 5/4)').matches;
  const problems = [
    ...(await tapEach(sheet, 'vs Bot', beside)),
    ...(await tapEach(sheet, 'vs Friend', beside)),
  ];
  // Each problem once, as first seen.
  const seen = new Map<string, string>();
  for (const problem of problems) {
    const what = problem.slice(problem.indexOf(': ') + 2);
    if (!seen.has(what)) seen.set(what, problem);
  }
  expect([...seen.values()]).toStrictEqual([]);
  await userEvent.keyboard('{Escape}');
  await settle();
  localStorage.removeItem(PLAY_OPPONENT_STORAGE_KEY);
}
