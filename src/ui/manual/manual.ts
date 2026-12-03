import type { Matchup } from '../../app/matchup.ts';
import type { BallDefinition } from '../../sim/types.ts';
import { createBallGrid } from '../balls/ball-grid.ts';
import { element, setText } from '../dom.ts';
import { BALLS_TITLE } from './manual-title.ts';
import { createScreenHeader } from '../screen-header.ts';
import { createViewTabs } from '../view-tabs.ts';
import { createMatchupSpectrum } from './matchup-spectrum.ts';
import { createBallDetail } from './ball-detail.ts';

export interface ManualActions {
  readonly onBack: () => void;
  /** A ball's entry: from the roster, from a matchup, or from ‹ ›. */
  readonly onOpen: (id: string) => void;
  /** The index's tab: the roster or the matchup chart. */
  readonly onTab: (chart: boolean) => void;
  readonly onTry: (matchup: Matchup) => void;
}

export interface Manual {
  setVisible(visible: boolean): void;
  /** The roster or the chart, or one ball's entry; focus goes to the heading. */
  show(ball: string | undefined, chart: boolean): void;
}

/**
 * The ball manual, phone first: the roster as the shared ball grid, and one entry per ball (its
 * detail) with the previous and next balls at its foot, to step through the roster in order. Everything comes from the definitions and
 * the counter map, so it can't go stale.
 */

export function createManual(
  root: HTMLElement,
  balls: readonly BallDefinition[],
  actions: ManualActions,
): Manual {
  root.replaceChildren();
  root.classList.add('manual');
  const roster = balls.map((ball) => ball.id);
  const header = createScreenHeader(BALLS_TITLE, 'Back', actions.onBack, {
    legend: true,
    tab: 'balls',
  });

  const index = element('section', 'manual-index');
  const grid = createBallGrid(balls, {
    label: 'Balls',
    onPick: (id) => {
      actions.onOpen(id);
    },
  });
  const chart = createMatchupSpectrum(balls, (id) => {
    actions.onOpen(id);
  });
  // Two views of one screen: tabs, never the chosen-option look (ADR 0087).
  const tabs = createViewTabs<boolean>(
    'manual-view',
    'Show',
    [
      { value: false, text: 'Balls', panel: grid.element },
      { value: true, text: 'Matchup chart', panel: chart.element },
    ],
    false,
    (showChart) => {
      actions.onTab(showChart);
    },
  );
  index.append(tabs.element, grid.element, chart.element);

  const entry = element('section', 'manual-entry');
  const steps = element('div', 'manual-steps');
  const previous = element('button', 'hud-button manual-step');
  previous.type = 'button';
  const next = element('button', 'hud-button manual-step');
  next.type = 'button';
  // Where this ball sits in the roster ("5 of 35"): on a phone the steps are a bar that stays
  // above the tab bar, and the count says the pages run in order (manual.css).
  const count = element('span', 'manual-step-count');
  steps.append(previous, count, next);
  let current: string | undefined;
  const step = (by: -1 | 1) => () => {
    const at = roster.indexOf(current ?? '');
    const id = roster[(at + by + roster.length) % roster.length];
    if (id !== undefined) actions.onOpen(id);
  };
  previous.addEventListener('click', step(-1));
  next.addEventListener('click', step(1));
  const detail = createBallDetail(balls, {
    onOpen: (id) => {
      actions.onOpen(id);
    },
    onTry: actions.onTry,
  });
  entry.append(detail.element, steps);

  root.append(header.element, index, entry);

  return {
    setVisible(visible) {
      root.hidden = !visible;
    },
    show(ball, showChart) {
      current = ball;
      tabs.select(showChart);
      grid.element.hidden = showChart;
      chart.element.hidden = !showChart;
      index.hidden = ball !== undefined;
      entry.hidden = ball === undefined;
      const name = balls.find((b) => b.id === ball)?.name;
      // The Balls tab has no Back; a ball's own page, opened from it, does (ADR 0081).
      header.setTitle(name ?? BALLS_TITLE);
      header.setBack(ball !== undefined);
      if (ball !== undefined) {
        detail.show(ball);
        const at = roster.indexOf(ball);
        const nameAt = (i: number) => balls[(i + roster.length) % roster.length]?.name ?? '';
        // The neighbours by name, so stepping through the roster says where it goes.
        setText(previous, `‹ ${nameAt(at - 1)}`);
        setText(next, `${nameAt(at + 1)} ›`);
        setText(count, `${String(at + 1)} of ${String(roster.length)}`);
        previous.setAttribute('aria-label', `Previous ball: ${nameAt(at - 1)}`);
        next.setAttribute('aria-label', `Next ball: ${nameAt(at + 1)}`);
      } else {
        grid.update({ pressed: [] });
      }
      // A new page is announced from its heading; switching the view with its tabs keeps focus on
      // the tabs, so the arrows go on working (ADR 0087).
      if (!tabs.element.contains(document.activeElement)) header.focus();
    },
  };
}
