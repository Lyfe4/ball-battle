// The draft's versus strip on a phone held upright (ADR 0095 addendum of 2026-12-06): the chosen
// ball's name on one line beside its drawing, never broken inside a word (an iPhone showed
// "Necroman / cer") and never cut short, for every ball of the roster, and their slots whole
// inside the strip. A real choice shows the name; every other name is measured in its place.
import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { FIRST_SERIES_STORAGE_KEY } from '../app/first-series.ts';
import { SPEED_STORAGE_KEY } from '../app/speed.ts';
import { READY_CARD_STORAGE_KEY, TIPS_STORAGE_KEY } from '../app/tips.ts';
import { BALLS } from '../sim/balls/index.ts';
import { settle, until, visible } from './page-support.ts';
import { openAs } from './shell-routes-support.ts';

const click = (target: Element) => userEvent.click(target, { timeout: 10_000 });
const turn = () => visible('.draft-turn')[0]?.dataset['turn'];
const theirs = () => visible('.draft-tray[data-side="b"] .draft-slot:not(.draft-slot-empty)');
const free = () => visible('.draft-step .ball-tile:not([aria-disabled="true"])');

/** Where `name` does not fit the strip's words on one line, whole. */
function misfit(words: HTMLElement, name: string): string | undefined {
  const probe = words.cloneNode() as HTMLElement;
  probe.textContent = name;
  words.after(probe);
  words.hidden = true;
  const lineHeight = Number.parseFloat(getComputedStyle(probe).lineHeight);
  const wide = probe.scrollWidth > probe.clientWidth;
  const tall = probe.getBoundingClientRect().height > lineHeight * 1.5;
  probe.remove();
  words.hidden = false;
  if (!wide && !tall) return undefined;
  return `${name}: ${wide ? 'cut short' : 'on two lines'}`;
}

export async function runStripNamesFlow(): Promise<void> {
  localStorage.setItem(FIRST_SERIES_STORAGE_KEY, 'graduated');
  localStorage.setItem(SPEED_STORAGE_KEY, '2');
  localStorage.setItem(READY_CARD_STORAGE_KEY, 'off');
  localStorage.setItem(TIPS_STORAGE_KEY, 'off');
  await openAs({ online: false, accounts: false }, '?mode=bo5&fmt=reveal&step=draft');
  await document.fonts.load('700 1em "Bricolage Grotesque"');
  await until(() => visible('.draft-pool > .coin-toss').length === 0, 8_000, 'the toss to end');
  // The strip comes with their first pick: take one first if the player picks first.
  await until(() => turn() === 'a', 10_000, 'the player’s pick');
  if (theirs().length === 0) {
    await click(free()[0] ?? document.body);
    await click(visible('.draft-step .screen-footer .hud-button-primary')[0] ?? document.body);
    await until(() => turn() === 'a' && theirs().length > 0, 10_000, 'the bot’s pick');
  }
  // A real choice: the longest name still in the pool.
  const tiles = free();
  const longest = tiles
    .map((tile) => ({ tile, name: BALLS.find((ball) => ball.id === tile.dataset['ballId'])?.name }))
    .toSorted((a, b) => (b.name?.length ?? 0) - (a.name?.length ?? 0))[0];
  await click(longest?.tile ?? document.body);
  await settle();
  const strip = visible('.draft-step .versus-strip')[0];
  const words = visible('.versus-strip .versus-strip-words')[0];
  if (strip === undefined || words === undefined) throw new Error('No versus strip');
  expect(words.textContent).toBe(longest?.name);

  const problems = BALLS.map((ball) => misfit(words, ball.name)).filter(
    (line) => line !== undefined,
  );
  // Their slots, all six, whole inside the strip beside the name.
  const edge = strip.getBoundingClientRect();
  const head = visible('.versus-strip .versus-strip-head')[0]?.getBoundingClientRect();
  for (const [index, slot] of document.querySelectorAll('.versus-strip-ball').entries()) {
    if ((slot as HTMLElement).hidden) continue;
    const box = slot.querySelector('.versus-strip-icon')?.getBoundingClientRect();
    if (
      box === undefined ||
      box.width < 24 ||
      box.right > edge.right ||
      box.left < (head?.right ?? 0)
    ) {
      problems.push(`slot ${String(index + 1)} squeezed or outside the strip`);
    }
  }
  expect(problems).toStrictEqual([]);
}
