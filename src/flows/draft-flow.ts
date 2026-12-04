// The draft against the bot (ADR 0095) through the real page, at the project's size: Play drafts by
// default (Best of 5 · Reveal · Draft), the first draft's coach shows once, both trays and whose
// pick it is are in view with the pool's first row above the main action, the bot's pick lands
// after a beat (never at once), every pool ball wears its hint against the bot's picks, a taken
// ball is greyed with whose it is, Pick for me chooses one, and the finished draft goes straight
// to round 1's pick (no second coin toss). The rounds play to the end, every round a pick; the
// link names the draft; Rematch opens a new draft. Each bot level drafts and plays a whole series.
// Before the first pick the coin toss plays over the pool and says who picks first; then a chosen
// ball shows its mark under each of the bot's balls and a line in words, without moving anything,
// and the bot's balls that beat the player's wear the danger mark (2026-11-30).
// Every screen state passes axe and the controls' look, and the draft's header sits on the frame.
import { userEvent } from 'vitest/browser';
import { expect } from 'vitest';
import { BOT_LEVEL_STORAGE_KEY } from '../app/bot-level.ts';
import { SERIES_SETUP_STORAGE_KEY, SERIES_STORAGE_KEY } from '../app/series-save.ts';
import { SPEED_STORAGE_KEY } from '../app/speed.ts';
import { READY_CARD_STORAGE_KEY, TIPS_STORAGE_KEY } from '../app/tips.ts';
import { BOT_PICK_MS } from '../screens/series-draft.ts';
import { FIRST_DRAFT_STEPS, TAKEN_NOTES, TOSS_TURN_LINE } from '../ui/draft-text.ts';
import { check, linesOf, serious } from './a11y-flow.ts';
import { checkDraftCoach, placesOf } from './coach-support.ts';
import { controlProblems } from './controls-look-flow.ts';
import { slotProblems } from './draft-slots.ts';
import { headerAnchors } from './frame-anchors-flow.ts';
import { button, settle, until, visible } from './page-support.ts';
import { playMeta } from './play-sheet-support.ts';
import { PICKING_KEY } from './picking-key.ts';
import { follow, onScreen, openAs } from './shell-routes-support.ts';

const click = (target: Element) => userEvent.click(target, { timeout: 10_000 });
const textOf = (selector: string) => visible(selector)[0]?.textContent.trim();
const phase = () => document.querySelector<HTMLElement>('#series')?.dataset['phase'];
const upright = () => !matchMedia('(min-aspect-ratio: 5/4)').matches;
const desktop = () => matchMedia('(min-width: 64rem) and (min-aspect-ratio: 5/4)').matches;
/**
 * Where the pool starts on the page (not the window: a click may scroll it into view), to a tenth
 * of a pixel: Firefox scrolls by fractions, which leave the sum 0.00001 px off.
 */
const poolTop = () => {
  const box = visible('.draft-pool')[0]?.getBoundingClientRect();
  return box === undefined ? undefined : Math.round((box.top + window.scrollY) * 10) / 10;
};

/** Problems found along the way, reported together at the end. */
const found: string[] = [];
/** Drafts whose coin toss this run saw (at least the first one's). */
let tossesSeen = 0;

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
  // Each side's row (on a desktop a column of cards, its box the only one: the trays' steps aside).
  const parts = [...visible('.draft-tray'), visible('.draft-turn')[0], visible('.ball-tile')[0]];
  for (const part of parts) {
    const box = part?.getBoundingClientRect();
    // On a phone held upright the action is under the pool; beside, it has a column of its own.
    const floor = upright() ? (action?.top ?? window.innerHeight) : window.innerHeight;
    expect(
      box !== undefined && box.top >= 0 && Math.round(box.bottom) <= Math.round(floor),
      `${where}: ${part?.className ?? 'a part'} in view above the main action (${String(box?.top)}-${String(box?.bottom)} of ${String(floor)})`,
    ).toBe(true);
  }
  if (desktop()) checkSides(where);
  found.push(...slotProblems(document, where));
}

/** On a desktop (2026-12-03): your picks a column of cards left of the pool, theirs right of it. */
function checkSides(where: string): void {
  const pool = visible('.draft-pool')[0]?.getBoundingClientRect();
  const [a, b] = ['a', 'b'].map((side) =>
    visible(`.draft-tray[data-side='${side}']`)[0]?.getBoundingClientRect(),
  );
  if (pool === undefined || a === undefined || b === undefined)
    throw new Error(`${where}: no sides`);
  expect(a.right, `${where}: your picks left of the pool`).toBeLessThanOrEqual(pool.left);
  expect(b.left, `${where}: their picks right of the pool`).toBeGreaterThanOrEqual(pool.right);
  expect(Math.abs(a.top - b.top), `${where}: both columns start level`).toBeLessThanOrEqual(0.5);
  for (const icon of visible('.draft-slot-icon')) {
    expect(icon.getBoundingClientRect().width, `${where}: a card's ball`).toBe(64);
  }
}

/**
 * The chosen ball's line, "About the <ball> ›" included: beside and on a desktop from the first
 * choice, under the first draft's coach too; on a phone held upright, not in the first draft (the
 * coach keeps its room, so there is none for the line).
 */
function checkBallLine(where: string, teaches: boolean): void {
  // Shown or not by the layout's CSS (data-waits), so read as drawn.
  const line = visible('.draft-step .ball-line').find((node) => node.getClientRects().length > 0);
  if (teaches && upright()) {
    expect(line, `${where}: the line waits behind the coach`).toBeUndefined();
    return;
  }
  expect(line?.textContent, `${where}: the chosen ball's line`).toMatch(/^[^:]+: .+About /);
  // Beside, a first draft's line is under its coach, a scroll away on a phone turned sideways.
  if (teaches && !desktop()) return;
  const box = line?.getBoundingClientRect();
  expect(box !== undefined && box.bottom <= window.innerHeight, `${where}: the line in view`).toBe(
    true,
  );
}

const turn = () => visible('.draft-turn')[0]?.dataset['turn'];
/** What must not move as the first draft's coach settles, at the first pick. */
const AROUND_COACH = ['.draft-pool', ".draft-tray[data-side='a']", '.draft-turn', '.ball-line'];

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
  // The coin toss first, over the pool: nothing to take until it lands and is read. (Checked while
  // it still shows: a slow page may reach a later draft after its coin has gone.)
  if (visible('.draft-pool > .coin-toss').length > 0) {
    expect(textOf('.draft-turn-text')).toBe(TOSS_TURN_LINE);
    expect(visible('.draft-step .screen-footer .hud-button-primary')[0]?.textContent).toBe(
      'Wait for the toss',
    );
    tossesSeen += 1;
    const before = poolTop();
    await until(
      () => /picks? first/.test(textOf('.draft-pool .coin-toss-words') ?? ''),
      6_000,
      'the toss to land',
    );
    expect(textOf('.draft-pool .coin-toss-words')).toMatch(
      /^(You pick first|Bot picks first, so you show first in round 1)$/,
    );
    await checkState(`the ${level} draft's coin toss`);
    await until(() => visible('.draft-pool > .coin-toss').length === 0, 6_000, 'the toss to end');
    expect(poolTop(), 'the coin went; nothing moved').toBe(before);
  }
  // The banner (2026-11-30): whose pick, the pool lit on the player's and dimmed on the bot's.
  expect(textOf('.draft-turn-text')).toMatch(/^(Your pick|Bot picking…)$/);
  expect(visible('.draft-pool')[0]?.dataset['turn']).toBe(turn());
  checkFits(`the ${level} draft's start`);
  if (teaches) checkDraftCoach(`the ${level} draft's coach`);
  await checkState(`the ${level} draft's start`);
  let picks = 0;
  /** What the banner said on each of the player's picks. */
  const banners = new Set<string>();
  for (;;) {
    const botFrom = turn() === 'b' ? Date.now() : undefined;
    await until(() => turn() !== 'b', 10_000, 'the bot to pick');
    // The bot's picks land after a beat, never at once (ADR 0095).
    if (botFrom !== undefined) {
      expect(Date.now() - botFrom, 'the bot’s beat').toBeGreaterThanOrEqual(BOT_PICK_MS - 100);
    }
    if (turn() !== 'a') break;
    banners.add(textOf('.draft-turn-text') ?? '');
    expect(visible('.draft-pool')[0]?.dataset['turn'], 'the pool lit on the player’s pick').toBe(
      'a',
    );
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
    } else {
      const before = poolTop();
      await click(favoured ?? tiles[0] ?? document.body);
      expect(poolTop(), 'a choice moves nothing').toBe(before);
      if (picks === 0) checkBallLine(`the ${level} draft's first choice`, teaches);
    }
    if (theirs.length > 0) {
      // The chosen ball against each of the bot's: a mark under each, and the line in words.
      const marks = visible('.draft-tray[data-side="b"] .draft-slot-mark').filter(
        (mark) => mark.textContent !== '',
      );
      expect(marks.length, 'a mark under each of the bot’s balls').toBe(theirs.length);
      // In the game's words: favoured, never "beats" (ADR 0024).
      expect(textOf('.draft-versus')).toMatch(/ (favoured vs|weak vs|is even with) /);
      expect(textOf('.draft-versus')).not.toMatch(/beats|loses/);
    }
    const mine = visible('.draft-tray[data-side="a"] .draft-slot:not(.draft-slot-empty)');
    if (mine.length > 0 && theirs.length > 0) {
      // Each of the bot's balls marked as a danger names a ball of the player's it beats.
      for (const slot of visible('.draft-tray[data-side="b"] .draft-slot[data-danger="true"]')) {
        expect(slot.getAttribute('aria-label')).toMatch(/, favoured vs your /);
      }
    }
    const take = visible('.draft-step .screen-footer .hud-button-primary')[0];
    expect(take?.textContent).toMatch(/^Take /);
    if (picks === 2) await checkState(`the ${level} draft, a ball chosen`);
    const before = taken().length;
    const around = placesOf(AROUND_COACH);
    await click(take ?? document.body);
    picks += 1;
    found.push(...slotProblems(document, `the ${level} draft, pick ${String(picks)} taken`));
    if (picks === 1 && teaches) {
      expect(placesOf(AROUND_COACH), 'the coach settles; nothing moves').toStrictEqual(around);
    }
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
  // The snake gives the player two in a row: the banner says which of the two.
  expect([...banners].filter((line) => line.endsWith(' of 2')).toSorted()).toStrictEqual([
    'Your pick: 1 of 2',
    'Your pick: 2 of 2',
  ]);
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
  tossesSeen = 0;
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
      found.push(...slotProblems(document, 'the rematch’s draft'));
    }
  }
  if (upright()) expect(window.innerWidth).toBeLessThan(800);
  for (const key of [SERIES_STORAGE_KEY, SERIES_SETUP_STORAGE_KEY, BOT_LEVEL_STORAGE_KEY]) {
    localStorage.removeItem(key);
  }
  expect(tossesSeen, 'the first draft’s coin toss seen').toBeGreaterThan(0);
  expect(found).toStrictEqual([]);
}
