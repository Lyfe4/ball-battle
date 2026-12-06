// What the draft must keep in view at the project's size (ADR 0095, draft-flow.ts): no sideways
// scroll; the trays, whose pick it is and the pool's first row; and the main action. On a phone held
// upright the action is the sticky footer under the pool; beside (a phone turned sideways, ADR 0067)
// it is in the left column under the banner, where it ended at 383 px of 375 at 812 x 375 and was
// off screen at 667 x 320 until 2026-12-07; now it sticks under the banner as the pool scrolls. On a
// desktop each side's picks are a column of cards either side of the pool (2026-12-03).
import { expect } from 'vitest';
import { slotProblems } from './draft-slots.ts';
import { visible } from './page-support.ts';

const upright = () => !matchMedia('(min-aspect-ratio: 5/4)').matches;
const desktop = () => matchMedia('(min-width: 64rem) and (min-aspect-ratio: 5/4)').matches;
const span = (box: DOMRect | undefined) => `${String(box?.top)}-${String(box?.bottom)}`;
/** Wholly inside the window, from `floor` up (to the pixel: boxes are laid out to fractions). */
const inView = (box: DOMRect | undefined, floor = window.innerHeight): boolean =>
  box !== undefined && box.top >= 0 && Math.round(box.bottom) <= Math.round(floor);

/**
 * The main action and whose pick it is, wholly in the window wherever the page has scrolled: the
 * banner sticks at the top and the action at the bottom (upright) or under the banner (beside,
 * where the trays stick over the banner too, 2026-12-06).
 */
export function checkActionSeen(where: string): void {
  const parts = ['.draft-step .screen-footer .hud-button-primary', '.draft-turn'];
  // A phone turned sideways sticks the trays over the banner: their marks are the comparison there.
  if (!upright() && !desktop()) parts.push('.draft-trays');
  for (const selector of parts) {
    const box = visible(selector)[0]?.getBoundingClientRect();
    expect(
      inView(box),
      `${where}: ${selector} in view (${span(box)} of ${String(innerHeight)})`,
    ).toBe(true);
  }
}

/**
 * At the top of the page: no sideways scroll, the trays, the turn and the pool's first row in view
 * (above the main action upright), and the main action itself; problems with the slots in `found`.
 */
export function checkFits(where: string, found: string[]): void {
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
      inView(box, floor),
      `${where}: ${part?.className ?? 'a part'} in view above the main action (${span(box)} of ${String(floor)})`,
    ).toBe(true);
  }
  checkActionSeen(where);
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

const drawn = (node: Element | undefined) =>
  node !== undefined &&
  node.getClientRects().length > 0 &&
  getComputedStyle(node).display !== 'none';

/**
 * The chosen ball against their picks (2026-12-06), in one place: on a phone held upright the
 * strip just above the main action, a mark under each of theirs and their "!" there, the trays'
 * marks gone; beside and on a desktop the trays' own marks, no strip. With `chosen` false nothing is
 * chosen: no marks, the strip still in view once they have picked.
 */
export function checkVersus(where: string, chosen = true): void {
  const theirs = visible('.draft-tray[data-side="b"] .draft-slot:not(.draft-slot-empty)').length;
  const strip = visible('.draft-step .versus-strip')[0];
  const trayMarks = visible('.draft-tray[data-side="b"] .draft-slot-mark').filter(drawn);
  const dangers = visible('.draft-tray[data-side="b"] .draft-slot[data-danger="true"]').length;
  const marked = (marks: readonly HTMLElement[]) =>
    marks.filter((mark) => mark.textContent !== '').length;
  if (!upright()) {
    expect(drawn(strip), `${where}: no strip beside`).toBe(false);
    expect(marked(trayMarks), `${where}: a mark under each of theirs`).toBe(chosen ? theirs : 0);
    return;
  }
  expect(trayMarks, `${where}: the trays' marks only in the strip`).toHaveLength(0);
  if (theirs === 0) {
    expect(drawn(strip), `${where}: no strip before they pick`).toBe(false);
    return;
  }
  expect(drawn(strip), `${where}: the strip`).toBe(true);
  const box = strip?.getBoundingClientRect();
  const take = visible(
    '.draft-step .screen-footer .hud-button-primary',
  )[0]?.getBoundingClientRect();
  expect(inView(box), `${where}: the strip in view (${span(box)})`).toBe(true);
  expect(
    box !== undefined && take !== undefined && box.bottom <= take.top,
    `${where}: the strip just above the main action`,
  ).toBe(true);
  const icons = visible('.versus-strip .versus-strip-ball:not(.versus-strip-empty)');
  expect(icons, `${where}: each of theirs in the strip`).toHaveLength(theirs);
  const marks = visible('.versus-strip .versus-strip-mark');
  expect(marked(marks), `${where}: a mark under each of theirs`).toBe(chosen ? theirs : 0);
  const shownDangers = visible('.versus-strip .versus-strip-danger').filter(drawn);
  expect(shownDangers, `${where}: their "!" in the strip`).toHaveLength(dangers);
}
