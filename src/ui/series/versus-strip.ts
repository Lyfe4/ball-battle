// The draft's versus strip (ADR 0095 addendum of 2026-12-06): the ball the player has chosen
// against each of their picks so far, just above the main action, where the eye is while choosing.
// On the left the chosen ball (its drawing and name), or what to do; on the right their picks in a
// row, each with the chosen ball's mark under it (the marks every screen uses, marks.ts) and the
// "!" on one that beats one of the player's. Its room is kept whatever it shows: choosing a ball or
// a pick landing changes drawings and words, never its height. It repeats for the eye what their
// tray's slots and the line under the trays already say in words (draft-trays.ts), so it is hidden
// from screen readers; the stylesheet shows one or the other, never both: the strip on a phone held
// upright, the trays' marks beside and on a desktop, in view there (versus-strip.css).
import { drawBallIcon } from '../../render/ball-icon.ts';
import type { BallDefinition } from '../../sim/types.ts';
import { element, setAttr, setHidden, setText } from '../dom.ts';
import { markSymbol } from '../symbol-tooltip.ts';
import { MARK_OF, type TrayHints } from './draft-trays.ts';

const ICON_PX = 26;
const CHOSEN_PX = 22;
/** Enough room for the biggest draft (ranked's 8), as the trays. */
const MOST = 8;

export interface VersusStrip {
  readonly element: HTMLElement;
  /** Shows `chosen` (none: what to do) against `theirs`, in `size` slots. */
  show(
    chosen: BallDefinition | undefined,
    theirs: readonly (BallDefinition | undefined)[],
    size: number,
    hints: TrayHints,
  ): void;
}

/** A canvas as it was made: blank, sized by the stylesheet, its room kept. */
function blank(icon: HTMLCanvasElement): void {
  icon.removeAttribute('width');
  icon.removeAttribute('height');
  icon.removeAttribute('style');
}

export function createVersusStrip(): VersusStrip {
  const root = element('div', 'versus-strip');
  root.setAttribute('aria-hidden', 'true');
  root.dataset['symbolScope'] = '';
  const head = element('p', 'versus-strip-head');
  const chosenIcon = element('canvas', 'versus-strip-chosen');
  const words = element('span', 'versus-strip-words');
  head.append(chosenIcon, words);
  const list = element('div', 'versus-strip-balls');
  const items = Array.from({ length: MOST }, () => {
    const item = element('span', 'versus-strip-ball');
    const icon = element('canvas', 'versus-strip-icon');
    const mark = element('span', 'versus-strip-mark');
    const danger = element('span', 'draft-slot-danger versus-strip-danger', '!');
    markSymbol(danger, 'danger');
    item.append(icon, mark, danger);
    return { item, icon, mark, danger, drawn: '' };
  });
  list.append(...items.map(({ item }) => item));
  root.append(head, list);
  let chosenDrawn = '';

  return {
    element: root,
    show(chosen, theirs, size, hints) {
      setText(
        words,
        chosen?.name ?? (theirs.length === 0 ? 'Marks once they pick' : 'Tap a ball to compare'),
      );
      setAttr(root, 'data-chosen', String(chosen !== undefined));
      root.toggleAttribute('data-empty', theirs.length === 0);
      if ((chosen?.id ?? '') !== chosenDrawn) {
        chosenDrawn = chosen?.id ?? '';
        if (chosen === undefined) blank(chosenIcon);
        else drawBallIcon(chosenIcon, chosen, CHOSEN_PX);
      }
      root.style.setProperty('--versus-slots', String(size));
      items.forEach((slot, index) => {
        setHidden(slot.item, index >= size);
        const ball = theirs[index];
        slot.item.classList.toggle('versus-strip-empty', ball === undefined);
        const beaten = ball === undefined ? false : hints.threats.has(ball.id);
        setAttr(slot.item, 'data-danger', String(beaten));
        setHidden(slot.danger, !beaten);
        const standing = ball === undefined ? undefined : hints.versus?.of.get(ball.id);
        const mark = standing === undefined ? undefined : MARK_OF[standing];
        setText(slot.mark, mark?.text ?? '');
        setAttr(slot.mark, 'data-lean', mark?.lean ?? '');
        setAttr(slot.mark, 'data-level', standing === 2 || standing === -2 ? 'strong' : '');
        markSymbol(slot.mark, mark?.key);
        const id = ball?.id ?? '';
        if (slot.drawn !== id) {
          slot.drawn = id;
          if (ball === undefined) blank(slot.icon);
          else drawBallIcon(slot.icon, ball, ICON_PX);
        }
      });
    },
  };
}
