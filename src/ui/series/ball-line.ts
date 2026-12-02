// The ball just chosen, said where it is picked (ADR 0101 addendum, feedback 1's 1D): one line under
// the lineup's tray or the draft's trays, its name, its one-liner (the arena tip's sentence, ADR
// 0036) and a link to its manual page, so a newcomer learns a ball without leaving the pick. The
// line keeps its room from the first frame, so a tap changes words, never the layout; before any
// choice it says how to get one.
import type { BallDefinition } from '../../sim/types.ts';
import type { BallInfoLink } from '../balls/ball-link.ts';
import { element, setAttr, setHidden, setText } from '../dom.ts';
import { aboutLabel, BALL_LINE_EMPTY } from './ball-line-text.ts';

export interface BallLine {
  readonly element: HTMLElement;
  /** Says what `ball` does, or the empty line when none is chosen. */
  show(ball: BallDefinition | undefined): void;
}

export function createBallLine(link: BallInfoLink): BallLine {
  const root = element('p', 'ball-line');
  root.setAttribute('aria-live', 'polite');
  const name = element('strong', 'ball-line-name');
  const text = element('span', 'ball-line-text');
  const about = element('a', 'text-link ball-line-about');
  let shown: string | undefined;
  about.addEventListener('click', (event) => {
    // A modified click (new tab, new window) follows the href as a link does.
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    if (shown !== undefined) link.open(shown);
  });
  root.append(name, text, about);
  return {
    element: root,
    show(ball) {
      shown = ball?.id;
      root.classList.toggle('ball-line-empty', ball === undefined);
      setHidden(name, ball === undefined);
      setHidden(about, ball === undefined);
      setText(name, ball === undefined ? '' : `${ball.name}: `);
      setText(text, ball === undefined ? BALL_LINE_EMPTY : `${ball.description} `);
      if (ball !== undefined) {
        setText(about, aboutLabel(ball));
        setAttr(about, 'href', link.href(ball.id));
      }
    },
  };
}
