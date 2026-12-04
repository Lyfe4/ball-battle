// The draft's pick slots in a draft after the first in the same page (2026-12-04): a draft takes a
// ball each side, home's New series starts another, and from its coin toss on every slot holds its
// circle and ball (draft-slots.ts), no coach up. The page sits in a frame, so a desktop smaller
// than the project's screen is laid out too.
import { expect } from 'vitest';
import { FORMATS_TAUGHT_STORAGE_KEY } from '../app/first-series.ts';
import { TIPS_STORAGE_KEY } from '../app/tips.ts';
import { slotProblems } from './draft-slots.ts';
import { settle } from './page-support.ts';
import { PICKING_KEY } from './picking-key.ts';
import { backIn, type Framed, openFramed, shown, tossedIn, waitFor } from './reload-support.ts';

const DRAFT = '?mode=bo5&fmt=reveal&step=draft';

const turn = (framed: Framed) => shown(framed, '.draft-turn')[0]?.dataset['turn'];
const filled = (framed: Framed, side: string) =>
  shown(framed, `.draft-tray[data-side='${side}'] .draft-slot:not(.draft-slot-empty)`).length;

async function press(framed: Framed, selector: string): Promise<void> {
  const [first] = shown(framed, selector);
  if (first === undefined) throw new Error(`No ${selector}`);
  first.click();
  await settle();
}

/** Picks until each side has one more ball, looking at the slots after each pick. */
async function pickEach(framed: Framed, look: (where: string) => void): Promise<void> {
  const goal = { a: filled(framed, 'a') + 1, b: filled(framed, 'b') + 1 };
  for (;;) {
    await waitFor(framed, () => turn(framed) !== 'b', 10_000, 'the bot to pick');
    const made = filled(framed, 'a') + filled(framed, 'b');
    look(`after ${String(made)} picks`);
    if (filled(framed, 'a') >= goal.a && filled(framed, 'b') >= goal.b) return;
    if (turn(framed) !== 'a') throw new Error(`The draft ended early (${String(turn(framed))})`);
    const before = filled(framed, 'a');
    await press(framed, '.draft-step .ball-tile:not([aria-disabled="true"])');
    await press(framed, '.draft-step .screen-footer .hud-button-primary');
    await waitFor(framed, () => filled(framed, 'a') > before, 5_000, 'the pick to land');
  }
}

export async function runDraftSlotsFlow(size?: {
  readonly width: number;
  readonly height: number;
}): Promise<void> {
  // Past this device's first draft, so no coach is up; Play drafts, as it does by default.
  localStorage.setItem(FORMATS_TAUGHT_STORAGE_KEY, 'draft');
  localStorage.setItem(TIPS_STORAGE_KEY, 'off');
  localStorage.removeItem(PICKING_KEY);
  const framed = await openFramed('', size);
  const found: string[] = [];
  const look = (where: string) => {
    expect(shown(framed, '.draft-guide .coach-title'), `${where}: no coach`).toHaveLength(0);
    found.push(...slotProblems(framed.doc(), where));
  };
  const draftOpens = (what: string) =>
    waitFor(framed, () => framed.win().location.search === DRAFT, 5_000, what);

  await press(framed, '.home-play');
  await draftOpens('Play’s draft');
  look('the first draft’s coin toss');
  await tossedIn(framed);
  await pickEach(framed, (where) => {
    look(`the first draft, ${where}`);
  });

  // Held after its picks: home's New series forgets it and starts a draft in the same page.
  await backIn(framed);
  await press(framed, '.home-new-series');
  await draftOpens('a new draft');
  look('a new draft’s coin toss');
  await tossedIn(framed);
  await pickEach(framed, (where) => {
    look(`the new draft, ${where}`);
  });
  expect(found).toStrictEqual([]);
}
