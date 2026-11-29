// The draft against the bot (ADR 0095) through the real page, at the project's size: Play drafts by
// default (Best of 5 · Reveal · Draft), the first draft's coach shows once, both trays and whose
// pick it is are in view with the pool's first row above the main action, the bot's pick lands
// after a beat (never at once), every pool ball wears its hint against the bot's picks, a taken
// ball is greyed with whose it is, Pick for me chooses one, and the finished draft goes straight
// to round 1's pick (no second coin toss). The rounds play to the end, every round a pick; the
// link names the draft; Rematch opens a new draft. Each bot level drafts and plays a whole series.
// Every screen state passes axe and the controls' look, and the draft's header sits on the frame.
import { userEvent } from 'vitest/browser';
import { expect } from 'vitest';
import { BOT_LEVEL_STORAGE_KEY } from '../app/bot-level.ts';
import { SERIES_SETUP_STORAGE_KEY, SERIES_STORAGE_KEY } from '../app/series-save.ts';
import { SPEED_STORAGE_KEY } from '../app/speed.ts';
import { READY_CARD_STORAGE_KEY, TIPS_STORAGE_KEY } from '../app/tips.ts';
import { BOT_PICK_MS } from '../screens/series-draft.ts';
import { FIRST_DRAFT_STEPS, TAKEN_NOTES } from '../ui/draft-text.ts';
import { check, linesOf, serious } from './a11y-flow.ts';
import { controlProblems } from './controls-look-flow.ts';
import { headerAnchors } from './frame-anchors-flow.ts';
import { button, settle, until, visible } from './page-support.ts';
import { playMeta } from './play-sheet-support.ts';
import { PICKING_KEY } from './picking-key.ts';
import { follow, onScreen, openAs } from './shell-routes-support.ts';

const click = (target: Element) => userEvent.click(target, { timeout: 10_000 });
const textOf = (selector: string) => visible(selector)[0]?.textContent.trim();
const phase = () => document.querySelector<HTMLElement>('#series')?.dataset['phase'];
const upright = () => !matchMedia('(min-aspect-ratio: 5/4)').matches;

/** Problems found along the way, reported together at the end. */
const found: string[] = [];

async function checkState(where: string): Promise<void> {
  await settle();
  found.push(...controlProblems(where, document.getElementById('stage') ?? document));
  const a11y = serious(await check(where));
  if (a11y.length > 0) found.push(`${where}: ${linesOf(a11y)}`);
}

/** No sideways scroll, and on a phone the trays, the turn and the pool's top above the action. */
function checkFits(where: string): void {
  const doc = document.documentElement;
  expect(doc.scrollWidth > doc.clientWidth, `${where}: no sideways scroll`).toBe(false);
  const action = visible('.draft-step .screen-footer')[0]?.getBoundingClientRect();
  const parts = [visible('.draft-trays')[0], visible('.draft-turn')[0], visible('.ball-tile')[0]];
  for (const part of parts) {
    const box = part?.getBoundingClientRect();
    // On a phone held upright the action is under the pool; beside, it has a column of its own.
    const floor = upright() ? (action?.top ?? window.innerHeight) : window.innerHeight;
    expect(
      box !== undefined && box.top >= 0 && Math.round(box.bottom) <= Math.round(floor),
      `${where}: ${part?.className ?? 'a part'} in view above the main action`,
    ).toBe(true);
  }
}

const turn = () => visible('.draft-turn')[0]?.dataset['turn'];
const taken = () => visible('.draft-step .ball-tile[aria-disabled="true"]');

/** The draft from its first pick to round 1's pick, choosing balls the hints favour. */
async function draft(level: string, teaches: boolean): Promise<void> {
  expect(location.search).toBe('?mode=bo5&fmt=reveal&step=draft');
  headerAnchors(`the ${level} draft`);
  expect(textOf('.draft-step .screen-title')).toBe('Draft');
  expect(textOf('.draft-step .lineup-mode-name')).toBe('Best of 5 · Reveal · Draft');
  expect(visible('.draft-guide .coach-title').map((node) => node.textContent)).toStrictEqual(
    teaches ? [FIRST_DRAFT_STEPS.title] : [],
  );
  expect(textOf('.draft-turn-text')).toMatch(/won the toss/);
  checkFits(`the ${level} draft's start`);
  await checkState(`the ${level} draft's start`);
  let picks = 0;
  for (;;) {
    const botFrom = turn() === 'b' ? Date.now() : undefined;
    await until(() => turn() !== 'b', 10_000, 'the bot to pick');
    // The bot's picks land after a beat, never at once (ADR 0095).
    if (botFrom !== undefined) {
      expect(Date.now() - botFrom, 'the bot’s beat').toBeGreaterThanOrEqual(BOT_PICK_MS - 100);
    }
    if (turn() !== 'a') break;
    const tiles = visible('.draft-step .ball-tile:not([aria-disabled="true"])');
    // The bot has picked: the pool wears hints against its balls.
    const theirs = visible('.draft-tray[data-side="b"] .draft-slot:not(.draft-slot-empty)');
    if (theirs.length > 0) {
      const marked = tiles.filter((tile) => tile.querySelector('.ball-tile-mark')?.textContent);
      expect(marked.length, 'hints against the bot’s picks').toBeGreaterThan(0);
    }
    const favoured = tiles.find((tile) =>
      tile.querySelector('.ball-tile-mark')?.textContent.startsWith('▲'),
    );
    if (picks === 1) {
      // Pick for me chooses a ball; the main action takes it.
      await click(button('Pick for me'));
    } else await click(favoured ?? tiles[0] ?? document.body);
    const take = visible('.draft-step .screen-footer .hud-button-primary')[0];
    expect(take?.textContent).toMatch(/^Take /);
    if (picks === 2) await checkState(`the ${level} draft, a ball chosen`);
    const before = taken().length;
    await click(take ?? document.body);
    picks += 1;
    expect(taken().length, 'the ball taken out of the pool').toBe(before + 1);
    if (turn() === 'b' && picks >= 3) {
      // Mid-draft: the bot is picking, its waiting ball shows, the taken balls say whose.
      const notes = taken().map((tile) => tile.querySelector('.ball-tile-note')?.textContent);
      expect(notes).toContain(TAKEN_NOTES.a);
      expect(visible('.draft-turn .waiting-ball'), 'the bot’s waiting ball').toHaveLength(1);
      const doc = document.documentElement;
      expect(doc.scrollWidth > doc.clientWidth, 'no sideways scroll mid-draft').toBe(false);
    }
  }
  expect(picks, 'six picks of the player’s').toBe(6);
  // Straight on to round 1's pick, in the draft's place, with no coin toss of its own.
  await until(() => location.search.includes('step=answer'), 5_000, 'round 1’s pick');
  expect(visible('.coin-toss')).toHaveLength(0);
  expect(visible('.answer-step .pick-row')).toHaveLength(6);
  await checkState(`the ${level} draft's round 1 pick`);
}

/** The rounds, each a pick, to the result. */
async function rounds(level: string): Promise<void> {
  await click(visible('.answer-step .pick-row-pick')[0] ?? document.body);
  for (;;) {
    await until(() => phase() !== 'playing', 150_000, `a ${level} round to end`);
    if (phase() === 'finished') break;
    const picks = visible('#series .pick-row-pick');
    // Every round of a draft is a pick: the last one too (a ball spare).
    expect(picks.length, `a ${level} round's pick`).toBeGreaterThan(0);
    await click(picks[0] ?? document.body);
    await until(() => phase() === 'playing', 5_000, 'the next round');
  }
  const params = new URLSearchParams(location.search);
  expect(params.get('draft')).toBe('6');
  expect(params.get('bot')).toBe(level);
  expect(params.get('la')?.split(',')).toHaveLength(6);
  await checkState(`the ${level} draft's result`);
}

export async function runDraftFlow(levels: readonly string[]): Promise<void> {
  found.length = 0;
  localStorage.removeItem(PICKING_KEY);
  localStorage.setItem(SPEED_STORAGE_KEY, '2');
  localStorage.setItem(READY_CARD_STORAGE_KEY, 'off');
  localStorage.setItem(TIPS_STORAGE_KEY, 'off');
  await openAs({ online: false, accounts: false }, '');
  for (const [index, level] of levels.entries()) {
    localStorage.setItem(BOT_LEVEL_STORAGE_KEY, level);
    for (const key of [SERIES_STORAGE_KEY, SERIES_SETUP_STORAGE_KEY]) localStorage.removeItem(key);
    await follow('');
    await onScreen('home');
    // Play drafts by default (ADR 0095).
    expect(playMeta()).toMatch(/^vs \w+ bot · Best of 5 · Reveal · Draft$/);
    await click(visible('.home-play')[0] ?? document.body);
    await settle();
    await draft(level, index === 0);
    await rounds(level);
    if (index === levels.length - 1) {
      // A draft's rematch is a new draft.
      await click(button('Rematch'));
      await until(() => location.search.includes('step=draft'), 5_000, 'a new draft');
      expect(visible('.draft-slot:not(.draft-slot-empty)').length).toBeLessThanOrEqual(1);
    }
  }
  if (upright()) expect(window.innerWidth).toBeLessThan(800);
  for (const key of [SERIES_STORAGE_KEY, SERIES_SETUP_STORAGE_KEY, BOT_LEVEL_STORAGE_KEY]) {
    localStorage.removeItem(key);
  }
  expect(found).toStrictEqual([]);
}
