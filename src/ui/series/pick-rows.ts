import { DESKTOP_LAYOUT } from '../../app/layout-query.ts';
import { drawBallIcon } from '../../render/ball-icon.ts';
import type { DefinitionLookup } from '../../sim/types.ts';
import { leanWordsOf, matchupTip, setMark, symbolOf } from '../balls/matchups.ts';
import { cue } from '../../sound/sound.ts';
import { holdBusy } from '../busy-button.ts';
import { element } from '../dom.ts';
import { markSymbol } from '../symbol-tooltip.ts';
import { createPickPlan } from './pick-plan.ts';
import { mattersOf } from './pick-focus.ts';
import { BOT_SEATS, type Seats } from './seats.ts';
import type { PickChoice } from './series-view.ts';

export interface PickRows {
  readonly element: HTMLElement;
  /**
   * Shows one row per option; rebuilt only when the choice changes. `coached` is the row the
   * first series' coach points at (coach.css), if any.
   */
  show(choice: PickChoice, seats?: Seats, coached?: string): void;
  /** Focuses the first option. */
  focus(options?: FocusOptions): void;
}

const OWN_PX = 32;
const VS_PX = 22;

/** Line words for a mark: "strongly favoured", "favoured", "even", "unfavoured" (no "against"). */
export const markWordsOf = (ball: string, face: string): string =>
  leanWordsOf(ball, face)
    .replace(/ (against|with)$/, '')
    .replace('slightly ', '');

/**
 * A round's pick (ADR 0106, after ADR 0025, 0035, 0037): one row per ball of the player's, each
 * marked against the one ball of theirs that matters now (pick-focus.ts): the ball they show when
 * answering, else their best answer to it, drawn beside the mark. The mark has its words on the
 * row, so no key is needed; the mark itself is its own 44 px tap target that explains (both balls,
 * who has the edge, why) and never picks; a tap anywhere else on the row picks it. Under the rows,
 * "Plan ahead: vs all theirs" folds the full chart (pick-plan.ts). Nothing says which ball they
 * will play: the player makes their own read.
 */
export function createPickRows(
  lookup: DefinitionLookup,
  onPick: (ball: string) => unknown,
): PickRows {
  const root = element('div', 'pick-rows');
  const rows = element('div', 'pick-rows-list');
  rows.setAttribute('role', 'group');
  rows.setAttribute('aria-label', 'Your pick');
  const plan = createPickPlan(lookup, () =>
    typeof matchMedia === 'function' ? matchMedia(DESKTOP_LAYOUT).matches : false,
  );
  root.append(rows, plan.element);
  const nameOf = (id: string) => lookup.get(id)?.name ?? id;
  let shown = '';

  function icon(id: string, px: number, className: string): HTMLCanvasElement {
    const canvas = element('canvas', className);
    canvas.setAttribute('aria-hidden', 'true');
    const ball = lookup.get(id);
    if (ball !== undefined) drawBallIcon(canvas, ball, px);
    return canvas;
  }

  function row(choice: PickChoice, ball: string, seats: Seats): HTMLElement {
    const holder = element('div', 'pick-row');
    holder.dataset['symbolScope'] = '';
    holder.dataset['ball'] = ball;
    const pick = element('button', 'pick-row-pick');
    // Its sound is the lock, once the pick is taken (sound.ts): never a tap before it as well.
    pick.dataset['sound'] = 'own';
    pick.type = 'button';
    const face = mattersOf(choice, ball);
    const own = element('span', 'pick-row-own');
    own.setAttribute('aria-hidden', 'true');
    own.append(icon(ball, OWN_PX, 'pick-row-icon'), element('span', 'pick-row-name', nameOf(ball)));
    pick.append(own);
    const verb = choice.kind === 'show' ? 'Show' : choice.kind === 'open' ? 'Open with' : 'Play';
    holder.append(pick);
    // Online a pick is a request: the ball tapped shows it is working and the others wait, so a
    // second tap (on it or another ball) never sends a second pick (busy-button.ts).
    pick.addEventListener('click', () => {
      if (rows.getAttribute('aria-busy') === 'true') return;
      const out = onPick(ball);
      if (!(out instanceof Promise)) {
        cue('lock');
        return;
      }
      rows.setAttribute('aria-busy', 'true');
      // Online, heard once the server has taken it: a refused pick never sounds locked.
      out.then(
        () => {
          cue('lock');
        },
        () => undefined,
      );
      void holdBusy(pick, out, `Picking ${nameOf(ball)}…`).finally(() => {
        rows.removeAttribute('aria-busy');
      });
    });
    if (face === undefined) {
      pick.setAttribute('aria-label', `${verb} ${nameOf(ball)}`);
      return holder;
    }
    const words = element('span', 'pick-row-lean', markWordsOf(ball, face));
    words.setAttribute('aria-hidden', 'true');
    pick.append(words);
    const answering = choice.kind === 'answer';
    const best = answering ? '' : `, ${seats.their} best answer`;
    pick.setAttribute(
      'aria-label',
      `${verb} ${nameOf(ball)}: ${leanWordsOf(ball, face)} ${nameOf(face)}${best}`,
    );
    // Nothing shown: the ball it is against, beside the mark.
    if (!answering) holder.append(icon(face, VS_PX, 'pick-row-vs'));
    // The mark beside the pick button, never inside it: a tap on it explains, never picks.
    const badge = element('button', 'pick-row-badge');
    setMark(badge, ball, face);
    badge.type = 'button';
    // Words for the eyes only: the pick button's name already says them.
    badge.tabIndex = -1;
    badge.setAttribute('aria-hidden', 'true');
    if (answering) badge.dataset['facing'] = 'true';
    markSymbol(badge, symbolOf(ball, face), {
      tip: matchupTip(ball, face, nameOf, 'yours'),
      tap: true,
    });
    holder.append(badge);
    return holder;
  }

  return {
    element: root,
    show(choice, seats = BOT_SEATS, coached) {
      const next = JSON.stringify([choice, seats, coached]);
      if (next === shown) return;
      shown = next;
      rows.replaceChildren(
        ...choice.options.map((ball) => {
          const holder = row(choice, ball, seats);
          if (ball === coached) holder.dataset['coached'] = '';
          return holder;
        }),
      );
      plan.show(choice, seats);
    },
    focus(options) {
      rows.querySelector<HTMLButtonElement>('.pick-row-pick')?.focus(options);
    },
  };
}
