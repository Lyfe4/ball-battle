// Every round's pick fits the screen (ADR 0106), at the project's size: a Best of 5 drafted against
// the bot (six balls a side), Reveal and Showdown, so each kind of pick is seen: answering their
// shown ball, showing first, and Showdown's opener. Answering, with "Plan ahead" closed and the page
// at its top, the banner, every pick row and the Plan ahead row are wholly in the window, with no
// sideways scroll; each row has one mark (44 px) and its words. Opening Plan ahead moves nothing
// above it, shows the chart (a mark per ball of theirs on every row), and is remembered: the next
// pick opens with it open. Shown failing on the chart every pick used before. With nothing shown
// (the addendum of 2026-12-07), the table: every row, the key and the action in the window, a mark
// for each of theirs on every row and every name whole; shown failing on the rows before it.
import { pickWith } from './pick-support.ts';
import { userEvent } from 'vitest/browser';
import { expect } from 'vitest';
import { PLAN_AHEAD_STORAGE_KEY } from '../app/plan-ahead.ts';
import { READY_CARD_STORAGE_KEY, TIPS_STORAGE_KEY } from '../app/tips.ts';
import { SERIES_SETUP_STORAGE_KEY, SERIES_STORAGE_KEY } from '../app/series-save.ts';
import { SPEED_STORAGE_KEY } from '../app/speed.ts';
import { frames, settle, until, visible } from './page-support.ts';
import { follow, openAs } from './shell-routes-support.ts';

type Kind = 'answer' | 'show' | 'open';

const phase = () => document.querySelector<HTMLElement>('#series')?.dataset['phase'];
const turn = () => visible('.draft-turn')[0]?.dataset['turn'];
const click = (target: Element | undefined) =>
  userEvent.click(target ?? document.body, { timeout: 10_000 });
const span = (box: DOMRect) => `${box.top.toFixed(0)}-${box.bottom.toFixed(0)}`;

/** The screen asking for a pick: round 1's step, or the series panel. */
const pickScope = () =>
  ['.answer-step', '#series'].find(
    (scope) => visible(`${scope} :is(.pick-row, .pick-table-row)`).length > 0,
  );

const kindOf = (scope: string): Kind => {
  const go = visible(`${scope} .pick-table-go`)[0]?.textContent ?? '';
  return go === '' ? 'answer' : go.includes('to show') ? 'show' : 'open';
};

/** Drafts with Pick for me until round 1's pick. */
async function draft(): Promise<void> {
  await until(() => visible('.draft-turn').length > 0, 5_000, 'the draft');
  await until(
    () => {
      if (location.search.includes('step=answer')) return true;
      if (turn() === 'a' && visible('.draft-pool > .coin-toss').length === 0) {
        visible('.draft-pick-for-me')[0]?.click();
        visible('.draft-step .screen-footer .hud-button-primary')[0]?.click();
      }
      return false;
    },
    60_000,
    'the draft to end',
    false,
  );
}

/** What of the pick screen in `scope` is not wholly in the window at the page's top. */
async function outOfView(scope: string): Promise<string[]> {
  window.scrollTo(0, 0);
  await frames(2);
  const parts = visible(
    `${scope} :is(.series-banner, .pick-clock, .pick-row, .pick-plan-summary, .pick-table-row, .pick-table-go, .pick-table .quick-legend)`,
  ).filter((node) => node.getClientRects().length > 0);
  return parts.flatMap((node) => {
    const box = node.getBoundingClientRect();
    const seen = box.top >= 0 && Math.round(box.bottom) <= window.innerHeight;
    return seen ? [] : [`${node.className} at ${span(box)} of ${String(window.innerHeight)}`];
  });
}

/**
 * Checks one pick screen, Plan ahead closed, then opens it and leaves it open: `remembered` says it
 * was left open at the pick before, so it must start open.
 */
async function checkPick(
  where: string,
  scope: string,
  kind: Kind,
  remembered: boolean,
  found: string[],
): Promise<void> {
  const doc = document.documentElement;
  if (doc.scrollWidth > doc.clientWidth) found.push(`${where}: a sideways scroll`);
  const plan = visible(`${scope} .pick-plan`)[0] as HTMLDetailsElement | undefined;
  if (plan !== undefined) {
    expect(plan.open, `${where}: Plan ahead as it was left`).toBe(remembered);
    if (plan.open) await click(plan.querySelector('summary') ?? undefined);
  }
  found.push(...(await outOfView(scope)).map((part) => `${where} (${kind}): ${part}`));
  const table = visible(`${scope} .pick-table-row`);
  if (kind !== 'answer') {
    expect(table.length, `${where}: the table's rows`).toBeGreaterThan(0);
    const columns = visible(`${scope} .pick-table-head`)[0]?.querySelectorAll('.pick-table-face');
    for (const row of table) {
      const marks = row.querySelectorAll('.pick-table-mark[data-symbol]');
      expect(marks.length, `${where}: a mark for each of theirs`).toBe(columns?.length);
      const name = row.querySelector<HTMLElement>('.pick-row-name');
      const whole = name !== null && name.scrollWidth <= name.clientWidth + 1;
      // Round 1's own step sideways is the one place a name gives way to its drawing.
      if (!whole && !(scope === '.answer-step' && matchMedia('(min-aspect-ratio: 5/4)').matches)) {
        found.push(`${where}: ${name?.textContent ?? ''} cut`);
      }
    }
    expect(plan, `${where}: no Plan ahead over the whole table`).toBeUndefined();
    return;
  }
  const rows = visible(`${scope} .pick-row`);
  for (const row of rows) {
    const badges = [...row.querySelectorAll<HTMLElement>('.pick-row-badge')];
    expect(badges, `${where}: one mark a row`).toHaveLength(1);
    const box = badges[0]?.getBoundingClientRect();
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
    expect(row.querySelector('.pick-row-lean')?.textContent).toMatch(/favoured|even/);
  }
  if (plan === undefined) return;
  // Opening Plan ahead moves nothing above it, and shows the whole chart.
  const before = rows.map((row) => row.getBoundingClientRect().top + window.scrollY);
  await click(plan.querySelector('summary') ?? undefined);
  await settle();
  expect(plan.open, `${where}: Plan ahead opens`).toBe(true);
  expect(localStorage.getItem(PLAN_AHEAD_STORAGE_KEY)).toBe('open');
  const after = rows.map((row) => row.getBoundingClientRect().top + window.scrollY);
  expect(after, `${where}: opening Plan ahead moves nothing`).toStrictEqual(before);
  const columns = plan.querySelectorAll('.pick-plan-head .pick-plan-face').length;
  const marks = plan.querySelectorAll('.pick-plan-row:not(.pick-plan-head) .pick-row-badge');
  expect(marks.length, `${where}: a mark for each of theirs, every row`).toBe(
    rows.length * columns,
  );
}

/** One drafted Best of 5 in `format`, every pick checked; the kinds of pick seen. */
async function series(format: string, found: string[]): Promise<Set<Kind>> {
  for (const key of [SERIES_STORAGE_KEY, SERIES_SETUP_STORAGE_KEY]) localStorage.removeItem(key);
  localStorage.setItem(PLAN_AHEAD_STORAGE_KEY, 'closed');
  await follow(`?mode=bo5&fmt=${format}&step=draft`);
  await draft();
  const kinds = new Set<Kind>();
  for (let pick = 1; ; pick += 1) {
    await until(() => pickScope() !== undefined || phase() === 'finished', 150_000, 'a pick');
    const scope = pickScope();
    if (scope === undefined) break;
    await settle();
    // The coin toss before round 1's pick plays first (ADR 0061).
    await until(() => visible('.coin-toss').length === 0, 8_000, 'the toss to end');
    const kind = kindOf(scope);
    kinds.add(kind);
    const remembered = localStorage.getItem(PLAN_AHEAD_STORAGE_KEY) === 'open';
    await checkPick(`${format} pick ${String(pick)}`, scope, kind, remembered, found);
    await pickWith(
      click,
      visible(`${scope} :is(.pick-row-pick, .pick-table-row)`)[0] ?? document.body,
    );
    await until(() => phase() === 'playing' || phase() === 'finished', 8_000, 'the round');
    await until(() => phase() !== 'playing', 150_000, 'the round to end');
  }
  return kinds;
}

export async function runPickFitFlow(): Promise<void> {
  localStorage.setItem(SPEED_STORAGE_KEY, '2');
  localStorage.setItem(READY_CARD_STORAGE_KEY, 'off');
  localStorage.setItem(TIPS_STORAGE_KEY, 'off');
  await openAs({ online: false, accounts: false }, '');
  const found: string[] = [];
  const kinds = new Set<Kind>();
  for (const format of ['reveal', 'showdown']) {
    for (const kind of await series(format, found)) kinds.add(kind);
  }
  expect([...kinds].toSorted(), 'every kind of pick seen').toStrictEqual([
    'answer',
    'open',
    'show',
  ]);
  expect(found).toStrictEqual([]);
  localStorage.removeItem(PLAN_AHEAD_STORAGE_KEY);
}
