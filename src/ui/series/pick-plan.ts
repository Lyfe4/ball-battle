// "Plan ahead: vs all theirs" (ADR 0106): under a round's pick rows, the full chart folded, for
// looking past this round in a Best of 5. Closed it is one row of the system, named for its
// purpose, their remaining balls drawn small on it so it is plain what opens, and its own
// Open / Close at the end. Open, their balls head the columns (the one answered ringed) and each
// ball of the player's is a row of marks, each a tap that explains (both balls, the edge, why);
// it never picks: the rows above are the one way to pick. Open or closed is remembered on the
// device (plan-ahead.ts); never chosen, a desktop starts it open.
import { loadPlanAhead, savePlanAhead } from '../../app/plan-ahead.ts';
import { drawBallIcon } from '../../render/ball-icon.ts';
import type { DefinitionLookup } from '../../sim/types.ts';
import { leanWordsOf, matchupTip, setMark, symbolOf } from '../balls/matchups.ts';
import { element, setHidden, setText } from '../dom.ts';
import { markSymbol } from '../symbol-tooltip.ts';
import type { Seats } from './seats.ts';
import type { PickChoice } from './series-view.ts';

const SUMMARY_PX = 18;
const HEAD_PX = 26;
const OWN_PX = 26;

export interface PickPlan {
  readonly element: HTMLElement;
  show(choice: PickChoice, seats: Seats): void;
}

const store = () => localStorage;

export function createPickPlan(lookup: DefinitionLookup, desktop: () => boolean): PickPlan {
  const root = element('details', 'pick-plan');
  const summary = element('summary', 'sheet-row pick-plan-summary');
  const title = element('span', 'pick-plan-title', 'Plan ahead: vs all theirs');
  const balls = element('span', 'pick-plan-balls');
  balls.setAttribute('aria-hidden', 'true');
  const toggle = element('span', 'pick-plan-toggle');
  summary.append(title, balls, toggle);
  const chart = element('div', 'pick-plan-chart');
  root.append(summary, chart);
  const nameOf = (id: string) => lookup.get(id)?.name ?? id;
  const drawToggle = () => {
    setText(toggle, root.open ? 'Close' : 'Open');
  };
  // Only the player's own tap is remembered (setting `open` below fires `toggle` too).
  summary.addEventListener('click', () => {
    savePlanAhead(store, !root.open);
  });
  root.addEventListener('toggle', drawToggle);

  function icon(id: string, px: number, className: string): HTMLCanvasElement {
    const canvas = element('canvas', className);
    canvas.setAttribute('aria-hidden', 'true');
    const ball = lookup.get(id);
    if (ball !== undefined) drawBallIcon(canvas, ball, px);
    return canvas;
  }

  return {
    element: root,
    show(choice, seats) {
      const { opponents } = choice;
      // One ball of theirs left: the rows already show it all.
      setHidden(root, opponents.length < 2);
      root.open = loadPlanAhead(store, desktop());
      drawToggle();
      balls.replaceChildren(...opponents.map((id) => icon(id, SUMMARY_PX, 'pick-plan-ball')));
      root.style.setProperty('--pick-columns', String(opponents.length));
      const head = element('div', 'pick-plan-row pick-plan-head');
      head.setAttribute('aria-hidden', 'true');
      head.append(
        element('span', 'pick-plan-label', `vs ${seats.their}`),
        ...opponents.map((face) => {
          const cell = icon(face, HEAD_PX, 'pick-plan-face');
          if (face === choice.facing) cell.dataset['facing'] = 'true';
          return cell;
        }),
      );
      const rows = choice.options.map((ball) => {
        const row = element('div', 'pick-plan-row');
        row.dataset['symbolScope'] = '';
        const own = element('span', 'pick-plan-own');
        own.append(
          icon(ball, OWN_PX, 'pick-row-icon'),
          element('span', 'pick-row-name', nameOf(ball)),
        );
        const leans = opponents.map((face) => `${leanWordsOf(ball, face)} ${nameOf(face)}`);
        own.setAttribute('role', 'img');
        own.setAttribute('aria-label', `${nameOf(ball)}: ${leans.join(', ')}`);
        const marks = opponents.map((face) => {
          const badge = element('button', 'pick-row-badge');
          setMark(badge, ball, face);
          badge.type = 'button';
          badge.tabIndex = -1;
          badge.setAttribute('aria-hidden', 'true');
          if (face === choice.facing) badge.dataset['facing'] = 'true';
          markSymbol(badge, symbolOf(ball, face), {
            tip: matchupTip(ball, face, nameOf, 'yours'),
            tap: true,
          });
          return badge;
        });
        row.append(own, ...marks);
        return row;
      });
      chart.replaceChildren(head, ...rows);
    },
  };
}
