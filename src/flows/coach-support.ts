// Where a coach sits (ADR 0090 addendum of 2026-12-04): against what it explains, its notch pointing
// into that thing's box, over nothing the player needs (the main action, a ball to pick, a pick
// row), and nothing around it moving when it settles. Read from the page as drawn: the notch is the
// coach's `::after`, a square turned so one corner points out (coach.css).
import { expect } from 'vitest';
import { visible } from './page-support.ts';

/** How far past the notch's tip its target may start: the gap between two parts, and some. */
const REACH_PX = 40;

const drawn = (selector: string): HTMLElement[] =>
  visible(selector).filter((node) => node.getClientRects().length > 0);

interface Notch {
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
}

/** The notch's tip and the way it points, in the window's pixels; undefined when none shows. */
function notchOf(coach: HTMLElement): Notch | undefined {
  const after = getComputedStyle(coach, '::after');
  if (after.display === 'none' || after.content === 'none') return undefined;
  const own = getComputedStyle(coach);
  const box = coach.getBoundingClientRect();
  const px = (value: string) => Number.parseFloat(value) || 0;
  // Unturned, the corner the notch shows points down and right; `rotate` turns it from there.
  const angle = ((45 + px(after.rotate)) * Math.PI) / 180;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const reach = (px(after.width) * Math.SQRT2) / 2;
  const cx = box.left + px(own.borderLeftWidth) + px(after.left) + px(after.width) / 2;
  const cy = box.top + px(own.borderTopWidth) + px(after.top) + px(after.height) / 2;
  return { x: cx + dx * reach, y: cy + dy * reach, dx, dy };
}

/** The notch shows and points into one of `targets` within REACH_PX. */
function checkNotch(where: string, coach: HTMLElement, targets: readonly string[]): void {
  const notch = notchOf(coach);
  if (notch === undefined) throw new Error(`${where}: the coach shows no notch`);
  const boxes = targets.flatMap(drawn).map((node) => node.getBoundingClientRect());
  let into = false;
  for (let step = 0; step <= REACH_PX && !into; step += 1) {
    const x = notch.x + notch.dx * step;
    const y = notch.y + notch.dy * step;
    into = boxes.some((b) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom);
  }
  const round = (n: number) => String(Math.round(n * 10) / 10);
  expect(
    into,
    `${where}: the notch (tip ${round(notch.x)},${round(notch.y)}, pointing ${round(notch.dx)},${round(notch.dy)}) points into ${targets.join(' or ')}`,
  ).toBe(true);
}

/**
 * The coach `selector` shows, its notch (unless settled) points into one of `targets`, and its box
 * covers none of `clear`.
 */
export function checkCoach(
  where: string,
  selector: string,
  targets: readonly string[],
  clear: readonly string[],
): void {
  const coach = drawn(selector)[0];
  if (coach === undefined) throw new Error(`${where}: no coach shows`);
  // Already acted on (a lineup kept full from the series before): quiet, no notch, in its place.
  if (!coach.hasAttribute('data-settled')) checkNotch(where, coach, targets);
  const own = coach.getBoundingClientRect();
  const covered = clear.flatMap(drawn).filter((node) => {
    const b = node.getBoundingClientRect();
    return own.left < b.right && own.right > b.left && own.top < b.bottom && own.bottom > b.top;
  });
  expect(
    covered.map((node) => node.className),
    `${where}: the coach covers nothing`,
  ).toStrictEqual([]);
}

/** Where each of `selectors` first shown sits on the page (not the window), to compare later. */
export function placesOf(selectors: readonly string[]): Record<string, string> {
  return Object.fromEntries(
    selectors.map((selector) => {
      const box = drawn(selector)[0]?.getBoundingClientRect();
      const place =
        box === undefined
          ? 'none'
          : `${String(Math.round(box.left))},${String(Math.round(box.top + window.scrollY))}`;
      return [selector, place];
    }),
  );
}

/** The lineup's coach ("How a series goes", "How Blind goes"): at the tray or the balls to pick. */
export const checkLineupCoach = (where: string): void => {
  checkCoach(
    where,
    '.lineup-guide',
    ['.lineup-step .lineup-tray', '.lineup-step .ball-grid'],
    ['.lineup-step .screen-footer .hud-button-primary', '.lineup-step .ball-tile'],
  );
};

/** What must not move as the lineup's coach settles, the lineup full. */
export const AROUND_LINEUP_COACH = ['.lineup-step .lineup-tray', '.lineup-step .ball-grid'];

/** A pick's coach ("Your first pick", "How Showdown goes", round 2's line): at the pick rows. */
export const checkPickCoach = (where: string, coach: string, step: string): void => {
  const rows = `${step} :is(.pick-row, .pick-table-row)`;
  checkCoach(where, coach, [`${step} .pick-rows`, rows], [rows]);
};

/** The first draft's coach: against your picks, the notch at them or the pool, over neither. */
export const checkDraftCoach = (where: string): void => {
  checkCoach(
    where,
    '.draft-guide',
    ['.draft-step .draft-tray', '.draft-step .draft-pool'],
    ['.draft-step .screen-footer .hud-button-primary', '.draft-step .ball-tile'],
  );
};
