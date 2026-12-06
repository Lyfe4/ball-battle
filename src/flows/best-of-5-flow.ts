// Best of 5 (ADR 0048) through the real page, in a frame it can reload (reload-support.ts). Run at
// 390 x 664 (Safari's iPhone with its toolbars, touch) and 1280 x 800. From home, the vs Bot setup's
// Best of 5 (kept across a reload) opens each format's lineup and becomes home's Play (ADR 0055); five balls fill one row of the tray; the pick
// chart shows every ball left against every one of the bot's, each mark a 44 px target and every
// name whole; mid-fight the score line and the five-round track fit with no sideways scroll; the
// series stops at three wins, a reload and a Back with Resume carry on where it was, and the
// decided link replays as a Best of 5.
import { expect } from 'vitest';
import { BOT_LEVEL_STORAGE_KEY } from '../app/bot-level.ts';
import { PLAY_FORMAT_STORAGE_KEY } from '../app/modes.ts';
import { SERIES_SETUP_STORAGE_KEY, SERIES_STORAGE_KEY } from '../app/series-save.ts';
import { SERIES_LENGTH_STORAGE_KEY } from '../app/series-length.ts';
import { SPEED_STORAGE_KEY } from '../app/speed.ts';
import { READY_CARD_STORAGE_KEY, TIPS_STORAGE_KEY } from '../app/tips.ts';
import type { Format } from '../sim/series.ts';
import { settle } from './page-support.ts';
import { comesBackTo, reloadsTo, steady, storage, tapBall, wait } from './reload-screen.ts';
import {
  backIn,
  buttonIn,
  openFramed,
  paramOf,
  reload,
  seriesPhase,
  shown,
  tossedIn,
  type Framed,
  visit,
  waitFor,
} from './reload-support.ts';
import { PICK, pickBall } from './pick-support.ts';

const NAMES: Readonly<Record<Format, string>> = {
  blind: 'Blind',
  reveal: 'Reveal',
  showdown: 'Showdown',
};

/** No sideways scroll anywhere on the page. */
function fitsWidth(framed: Framed, where: string): void {
  const doc = framed.doc().documentElement;
  expect({ where, wider: doc.scrollWidth > doc.clientWidth }).toStrictEqual({
    where,
    wider: false,
  });
}

/** The vs Bot setup, from its link (the Play tab's sheet sets rules in place since ADR 0081's
 * Option B): Best of 5 (kept across a reload), the format's card, the lineup. */
async function fromBotSetup(framed: Framed, format: Format): Promise<void> {
  await visit(framed, '?mode=bo3&fmt=reveal');
  const five = buttonIn(framed, 'Best of 5');
  if (five.getAttribute('aria-pressed') !== 'true') {
    five.click();
    await settle();
    // Kept in the setup's own entry, so a reload (or a Back to it) finds it as it was.
    await reload(framed);
    expect(buttonIn(framed, 'Best of 5').getAttribute('aria-pressed')).toBe('true');
  }
  expect(shown(framed, '.rules-rule')[0]?.textContent).toBe('5 balls each · first to 3 wins');
  const card = shown(framed, '.rules-card').find(
    (node) => node.querySelector('.rules-card-name')?.textContent === NAMES[format],
  );
  card?.click();
  await settle();
  buttonIn(framed, 'Choose lineup').click();
  await settle();
  expect({ mode: paramOf(framed, 'mode'), step: paramOf(framed, 'step') }).toStrictEqual({
    mode: 'bo5',
    step: 'lineup',
  });
}

/** Five balls, one row of the tray, then on to the series. */
async function buildLineup(framed: Framed, own: readonly string[]): Promise<void> {
  expect(shown(framed, '.lineup-mode-name')[0]?.textContent).toMatch(/^Best of 5 · /);
  // What a screen reader names the setup screen: its length too, not a fixed Best of 3.
  expect(framed.doc().querySelector('#series-setup')?.getAttribute('aria-label')).toBe(
    'Best of 5 setup',
  );
  for (const id of own) tapBall(framed, id);
  await settle();
  const slots = shown(framed, '.lineup-tray-slot');
  expect(slots).toHaveLength(5);
  const tops = new Set(slots.map((slot) => Math.round(slot.getBoundingClientRect().top)));
  expect(tops.size).toBe(1);
  fitsWidth(framed, 'lineup');
  shown(framed, '.lineup-step .screen-footer .hud-button-primary')[0]?.click();
  await settle();
}

/**
 * The pick (ADR 0106): answering, every ball left with one mark against the ball shown, and under
 * them Plan ahead's chart, every ball against every one of the bot's; readable and tappable. With
 * nothing shown (its addendum of 2026-12-07), the table: every ball against every one of theirs.
 */
function checkChart(framed: Framed, where: string, scope: string): void {
  const table = shown(framed, `${scope} .pick-table-row`);
  if (table.length > 0) {
    const heads = shown(framed, `${scope} .pick-table-head:not(.pick-table-head-second)`)[0];
    const columns = heads?.querySelectorAll('.pick-table-face').length ?? 0;
    expect(columns, `${where}: the table's columns`).toBeGreaterThan(0);
    for (const row of table) {
      expect(row.querySelectorAll('.pick-table-mark[data-symbol]'), where).toHaveLength(columns);
    }
    const cutNames = shown(framed, `${scope} .pick-table-row .pick-row-name`).filter(
      (name) => name.scrollWidth > name.clientWidth + 1 || name.getClientRects().length > 1,
    );
    expect({ where, cut: cutNames.map((name) => name.textContent) }).toStrictEqual({
      where,
      cut: [],
    });
    fitsWidth(framed, where);
    return;
  }
  const rows = shown(framed, `${scope} .pick-row`);
  expect(rows.length, `${where}: the pick rows`).toBeGreaterThan(0);
  expect(shown(framed, `${scope} .pick-row .pick-row-badge`)).toHaveLength(rows.length);
  const plan = shown(framed, `${scope} .pick-plan`)[0];
  const heads = plan?.querySelectorAll('.pick-plan-face').length ?? 0;
  const charted = plan?.querySelectorAll('.pick-plan-row .pick-row-badge').length ?? 0;
  expect(charted, `${where}: Plan ahead's chart`).toBe(heads < 2 ? charted : rows.length * heads);
  const badges = shown(framed, `${scope} .pick-row-badge`).filter(
    (node) => node.getClientRects().length > 0,
  );
  for (const badge of badges) {
    const box = badge.getBoundingClientRect();
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  }
  // Every name whole on its line: none cut short or wrapped mid-word.
  const cut = shown(framed, `${scope} .pick-row-name`).filter(
    (name) => name.scrollWidth > name.clientWidth + 1 || name.getClientRects().length > 1,
  );
  expect({ where, cut: cut.map((name) => name.textContent) }).toStrictEqual({ where, cut: [] });
  fitsWidth(framed, where);
}

/** Mid-fight: the score line, and the track with all five rounds. */
async function checkFight(framed: Framed, round: number): Promise<void> {
  const where = `fight ${String(round)}`;
  const line = shown(framed, '.series-bar-score-text')[0];
  if (line !== undefined) {
    // A phone: the compact score line opens the full track under the court.
    // The round on screen: a drawn round is fought again, so it can lag the fights counted here.
    expect(line.textContent).toMatch(/^Round [1-5] · You [0-2]–[0-2] Bot$/);
    shown(framed, '.series-bar-score')[0]?.click();
    await settle();
  }
  const heads = shown(framed, '#series .series-track-round').map((head) => head.textContent);
  expect(heads).toStrictEqual(['R1', 'R2', 'R3', 'R4', 'R5']);
  fitsWidth(framed, where);
  if (line !== undefined) {
    shown(framed, '.series-bar-score')[0]?.click();
    await settle();
  }
}

/** Plays the series to its end: each round fought, reloaded and resumed once along the way. */
async function playOut(framed: Framed, format: Format): Promise<void> {
  if (format !== 'blind') {
    expect(paramOf(framed, 'step')).toBe('answer');
    // The rows come with the toss's result (who shows first).
    await tossedIn(framed);
    checkChart(framed, `${format} round 1 pick`, '.answer-step');
    pickBall(shown(framed, `.answer-step ${PICK}`)[0]);
    await settle();
  }
  for (let round = 1; ; round += 1) {
    const where = `${format} fight ${String(round)}`;
    await waitFor(
      framed,
      () => shown(framed, '.ready-fight').length === 1,
      15_000,
      `${where} Fight!`,
    );
    shown(framed, '.ready-fight')[0]?.click();
    await wait(500);
    if (seriesPhase(framed) === 'playing') await checkFight(framed, round);
    await waitFor(framed, () => seriesPhase(framed) !== 'playing', 150_000, `${where} to end`);
    if (seriesPhase(framed) === 'finished') break;
    const between = await steady(framed, false);
    if (round === 2) {
      // A reload, then a Back and Resume, carry on exactly where it was (ADR 0042).
      await reloadsTo(framed, `${where} between rounds`, false, between);
      await backIn(framed);
      expect({ mode: paramOf(framed, 'mode'), step: paramOf(framed, 'step') }).toStrictEqual({
        mode: 'bo5',
        step: 'lineup',
      });
      buttonIn(framed, 'Resume series').click();
      await settle();
      await comesBackTo(framed, `${where} resumed`, false, between);
    }
    const pick = shown(framed, `#series ${PICK}`)[0];
    if (pick !== undefined) {
      checkChart(framed, `${where} next pick`, '#series');
      pickBall(pick);
    } else {
      shown(framed, '#series .hud-button-primary')[0]?.click();
    }
    await settle();
  }
}

/** The result: first to three, a Best of 5 link that names both lineups of five. */
function checkResult(framed: Framed, format: Format): string {
  const [you = 0, bot = 0] = (shown(framed, '#series .series-track-points')[0]?.textContent ?? '')
    .split('–')
    .map((side) => Number(side.trim()));
  expect({ format, top: Math.max(you, bot), low: Math.min(you, bot) < 3 }).toStrictEqual({
    format,
    top: 3,
    low: true,
  });
  expect(paramOf(framed, 'mode')).toBe('bo5');
  expect(paramOf(framed, 'lb')?.split(',')).toHaveLength(5);
  expect(shown(framed, '#series .series-bar-about')[0]?.textContent).toMatch(/^Best of 5 · /);
  fitsWidth(framed, `${format} result`);
  return framed.win().location.search;
}

export async function runBestOf5Flow(): Promise<void> {
  storage().setItem(SPEED_STORAGE_KEY, '2');
  storage().setItem(READY_CARD_STORAGE_KEY, 'off');
  storage().setItem(TIPS_STORAGE_KEY, 'off');
  storage().setItem(BOT_LEVEL_STORAGE_KEY, 'hard');
  for (const key of [SERIES_STORAGE_KEY, SERIES_SETUP_STORAGE_KEY, SERIES_LENGTH_STORAGE_KEY]) {
    storage().removeItem(key);
  }
  const framed = await openFramed('');
  const lineups: Readonly<Record<Format, readonly string[]>> = {
    reveal: ['necromancer', 'berserker', 'boomerang', 'storm', 'frost'],
    showdown: ['spartan', 'archer', 'venom', 'ghost', 'titan'],
    blind: ['brawler', 'sniper', 'quake', 'magnet', 'bloom'],
  };
  for (const format of ['reveal', 'showdown', 'blind'] as const) {
    await fromBotSetup(framed, format);
    await buildLineup(framed, lineups[format]);
    await playOut(framed, format);
    const link = checkResult(framed, format);
    // The decided link, opened afresh with nothing saved, replays as the same Best of 5.
    if (format === 'reveal') {
      for (const key of [SERIES_STORAGE_KEY, SERIES_SETUP_STORAGE_KEY]) storage().removeItem(key);
      await visit(framed, link);
      await waitFor(framed, () => seriesPhase(framed) !== 'none', 10_000, 'the link replayed');
      expect(shown(framed, '#series .series-bar-about')[0]?.textContent).toMatch(/^Best of 5/);
    }
  }
  // Home's Play now plays the last series set up against the bot: Best of 5 Blind (ADR 0055).
  storage().removeItem(SERIES_STORAGE_KEY);
  await visit(framed, '');
  expect(
    shown(framed, '.play-box-who, .play-box-rules').map((line) => line.textContent),
  ).toStrictEqual(['vs Bot', 'Best of 5 · Blind']);
  shown(framed, '.home-play')[0]?.click();
  await settle();
  expect({
    mode: paramOf(framed, 'mode'),
    fmt: paramOf(framed, 'fmt'),
    step: paramOf(framed, 'step'),
  }).toStrictEqual({ mode: 'bo5', fmt: null, step: 'lineup' });
  for (const key of [
    SERIES_STORAGE_KEY,
    SERIES_SETUP_STORAGE_KEY,
    SERIES_LENGTH_STORAGE_KEY,
    SPEED_STORAGE_KEY,
    READY_CARD_STORAGE_KEY,
    TIPS_STORAGE_KEY,
    BOT_LEVEL_STORAGE_KEY,
    PLAY_FORMAT_STORAGE_KEY,
  ]) {
    storage().removeItem(key);
  }
}
