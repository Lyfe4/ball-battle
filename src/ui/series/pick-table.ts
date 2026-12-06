import { drawBallIcon } from '../../render/ball-icon.ts';
import type { DefinitionLookup } from '../../sim/types.ts';
import { leanWordsOf, matchupTip, setMark, symbolOf } from '../balls/matchups.ts';
import { createMatchupLegend } from '../balls/matchup-legend.ts';
import { cue } from '../../sound/sound.ts';
import { isBusy, holdBusy } from '../busy-button.ts';
import { element, newButton, setAttr, setText } from '../dom.ts';
import { markSymbol } from '../symbol-tooltip.ts';
import type { Seats } from './seats.ts';
import type { PickChoice } from './series-view.ts';

export interface PickTable {
  readonly element: HTMLElement;
  /** Draws the table for a pick with nothing shown (showing first, Showdown's opener). */
  show(choice: PickChoice, seats: Seats, coached?: string): void;
  /** Focuses the first row. */
  focus(options?: FocusOptions): void;
}

const OWN_PX = 24;
const FACE_PX = 22;

/**
 * A pick with nothing of theirs shown (showing first, Showdown's opener; ADR 0106 addendum of
 * 2026-12-07): the whole matchup table, the player's remaining balls down the side against all of
 * theirs across the top, each cell the mark every screen uses, marks only, the key once under it.
 * There is no one ball to read the marks against, so the table is the question. A tap on a row
 * chooses that ball (the one chosen look, choice.css); the one main action under the table plays
 * it: "Show Ra", "Open with Ra". Nothing is chosen at first, so a stray tap never plays.
 */
export function createPickTable(
  lookup: DefinitionLookup,
  onPick: (ball: string) => unknown,
): PickTable {
  const root = element('div', 'pick-table');
  const grid = element('div', 'pick-table-grid');
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', 'Your balls against theirs');
  const legend = createMatchupLegend();
  const go = newButton('hud-button hud-button-primary pick-table-go');
  // Its sound is the lock, once the pick is taken (sound.ts): never a tap before it as well.
  go.dataset['sound'] = 'own';
  root.append(grid, legend.element, go);
  const nameOf = (id: string) => lookup.get(id)?.name ?? id;
  let shown = '';
  let chosen: string | undefined;
  let verb = 'Show';
  let rows: HTMLButtonElement[] = [];

  function icon(id: string, px: number, className: string): HTMLCanvasElement {
    const canvas = element('canvas', className);
    canvas.setAttribute('aria-hidden', 'true');
    const ball = lookup.get(id);
    if (ball !== undefined) drawBallIcon(canvas, ball, px);
    return canvas;
  }

  function drawChosen(): void {
    for (const row of rows) setAttr(row, 'aria-pressed', String(row.dataset['ball'] === chosen));
    setAttr(go, 'aria-disabled', chosen === undefined ? 'true' : 'false');
    setText(
      go,
      chosen === undefined ? `Choose a ball to ${verb.toLowerCase()}` : `${verb} ${nameOf(chosen)}`,
    );
  }

  go.addEventListener('click', () => {
    const ball = chosen;
    if (ball === undefined || isBusy(go)) return;
    const out = onPick(ball);
    if (!(out instanceof Promise)) {
      cue('lock');
      return;
    }
    // Online a pick is a request: the button works, the rows wait (busy-button.ts).
    grid.setAttribute('aria-busy', 'true');
    out.then(
      () => {
        cue('lock');
      },
      () => undefined,
    );
    void holdBusy(
      go,
      out,
      `${verb === 'Show' ? 'Showing' : 'Opening with'} ${nameOf(ball)}…`,
    ).finally(() => {
      grid.removeAttribute('aria-busy');
    });
  });

  function row(ball: string, opponents: readonly string[]): HTMLButtonElement {
    const button = newButton('pick-table-row choice');
    button.dataset['ball'] = ball;
    button.dataset['symbolScope'] = '';
    const own = element('span', 'pick-table-own');
    own.append(icon(ball, OWN_PX, 'pick-row-icon'), element('span', 'pick-row-name', nameOf(ball)));
    button.append(
      own,
      ...opponents.map((face) => {
        const mark = element('span', 'pick-table-mark');
        setMark(mark, ball, face);
        markSymbol(mark, symbolOf(ball, face), {
          tip: matchupTip(ball, face, nameOf, 'yours'),
        });
        return mark;
      }),
    );
    const leans = opponents.map((face) => `${leanWordsOf(ball, face)} ${nameOf(face)}`);
    button.setAttribute('aria-label', `${nameOf(ball)}: ${leans.join(', ')}`);
    button.addEventListener('click', () => {
      if (grid.getAttribute('aria-busy') === 'true') return;
      chosen = ball;
      drawChosen();
    });
    return button;
  }

  return {
    element: root,
    show(choice, seats, coached) {
      const next = JSON.stringify([choice, seats, coached]);
      if (next === shown) return;
      shown = next;
      chosen = undefined;
      verb = choice.kind === 'open' ? 'Open with' : 'Show';
      const { opponents } = choice;
      root.style.setProperty('--pick-columns', String(opponents.length));
      const head = (className: string) => {
        const node = element('div', className);
        node.setAttribute('aria-hidden', 'true');
        node.append(
          element('span', 'pick-table-corner'),
          ...opponents.map((face) => icon(face, FACE_PX, 'pick-table-face')),
        );
        return node;
      };
      rows = choice.options.map((ball) => row(ball, opponents));
      for (const r of rows) if (r.dataset['ball'] === coached) r.dataset['coached'] = '';
      // A phone turned sideways shows the table in two halves side by side, each under its own
      // head (pick-rows.css); elsewhere the second head is not drawn.
      const half = Math.ceil(rows.length / 2);
      root.style.setProperty('--pick-half', String(half));
      grid.replaceChildren(
        head('pick-table-head'),
        ...rows.slice(0, half),
        head('pick-table-head pick-table-head-second'),
        ...rows.slice(half),
      );
      legend.show(undefined);
      drawChosen();
    },
    focus(options) {
      rows[0]?.focus(options);
    },
  };
}
