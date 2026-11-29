// A finished series' result (ADR 0055): a sticker with who won and the score from the player's side,
// "Upset!" over it when the side favoured in fewer rounds won (ADR 0024 addendum of 2026-11-29),
// and, under a loss the player's picks were favoured in, one calm line that says so.
import { scoreOf, type SeriesState } from '../../sim/series.ts';
import { element, setAttr, setHidden } from '../dom.ts';
import { PICKS_RIGHT_LINE, resultWords, UPSET } from '../series-text.ts';
import { createSticker } from '../sticker.ts';
import type { Seats } from './seats.ts';
import { picksWereRight, seriesUpset } from './upsets.ts';

export interface SeriesResult {
  readonly element: HTMLElement;
  /** Cheap every frame: only changed parts are written. Hidden unless `finished`. */
  update(state: SeriesState, seats: Seats, finished: boolean): void;
}

export function createSeriesResult(): SeriesResult {
  const root = element('div', 'series-result');
  const sticker = createSticker();
  const fair = element('p', 'series-result-line', PICKS_RIGHT_LINE);
  root.append(sticker.element, fair);
  return {
    element: root,
    update(state, seats, finished) {
      setHidden(root, !finished);
      const plain = resultWords(state.winner, seats, scoreOf(state));
      const upset = finished && seriesUpset(state);
      const right = finished && picksWereRight(state, seats.you);
      const words = upset ? { ...plain, above: UPSET } : plain;
      setHidden(fair, !right);
      // Styled by who won from the player's side: `a` is always the player's colour.
      const won = state.winner === seats.you;
      setAttr(root, 'data-winner', state.winner === undefined ? '' : won ? 'a' : 'b');
      if (finished) sticker.show(words);
      const spoken = [upset ? UPSET : '', plain.spoken, right ? PICKS_RIGHT_LINE : ''];
      setAttr(root, 'aria-label', spoken.filter((part) => part !== '').join(' '));
    },
  };
}
