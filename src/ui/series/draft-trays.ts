// The draft's two trays (ADR 0095): your balls and the bot's (or the friend's, live), a row each, every slot a small
// drawing of the ball taken (empty until then), so both sides' picks are in view while the pool is
// read. The side whose turn it is wears the chosen look on its row's name. Read-only: a drafted
// ball is never given back. Their row also carries the hints in full (2026-11-30): under each of
// their balls, the mark of the ball the player has chosen against it; a ring and "!" on each of
// theirs that beats one of the player's; and a line under both rows saying it in words. The marks'
// room is kept when they are empty, so nothing moves as a ball is chosen. On a desktop (2026-12-03,
// draft on PC) each row is a column of big cards either side of the pool, each named.
import { BESIDE_LAYOUT, DESKTOP_LAYOUT } from '../../app/layout-query.ts';
import { drawBallIcon } from '../../render/ball-icon.ts';
import type { Standing } from '../../sim/counter-map.ts';
import type { Side } from '../../sim/series.ts';
import type { BallDefinition } from '../../sim/types.ts';
import { MARKS, STRONG_MARKS } from '../balls/marks.ts';
import { element, setAttr, setHidden, setText } from '../dom.ts';
import { threatSpoken, TRAY_NAMES } from '../draft-text.ts';
import { markSymbol } from '../symbol-tooltip.ts';
import type { SymbolKey } from '../symbols.ts';

const SLOT_ICON_PX = 30;
/** Beside (a phone turned sideways), where the slots are smaller (draft-step.css). */
const BESIDE_ICON_PX = 22;
/** On a desktop, where each slot is a card. */
const CARD_ICON_PX = 64;
/** Enough slots for the biggest draft (ranked's 8); a smaller one hides the rest. */
const MOST_SLOTS = 8;

/** The hints on their row: the chosen ball against each of theirs, and their threats. */
export interface TrayHints {
  /** The chosen ball's name and its standing against each of their balls; none when no choice. */
  readonly versus?: { readonly name: string; readonly of: ReadonlyMap<string, Standing> };
  /** Their balls that beat some of the player's, with the names of those they beat. */
  readonly threats: ReadonlyMap<string, readonly string[]>;
  /** The line under the rows. */
  readonly line: string;
}

export interface DraftTrays {
  readonly element: HTMLElement;
  /** Shows each side's balls in `size` slots, the side due to pick marked, each row named. */
  update(
    balls: Readonly<Record<Side, readonly string[]>>,
    size: number,
    turn: Side | undefined,
    names?: Readonly<Record<Side, string>>,
    hints?: TrayHints,
  ): void;
}

export interface Mark {
  readonly text: string;
  readonly key: SymbolKey;
  readonly lean: string;
  readonly words: string;
}

/** The chosen ball's mark against one of theirs: the marks every screen uses (marks.ts). */
export const MARK_OF: Readonly<Record<Standing, Mark>> = {
  2: {
    text: STRONG_MARKS.favoured,
    key: 'strongFavoured',
    lean: 'favoured',
    words: 'strongly favoured',
  },
  1: { text: MARKS.favoured, key: 'favoured', lean: 'favoured', words: 'favoured' },
  0: { text: MARKS.even, key: 'even', lean: 'even', words: 'even' },
  [-1]: { text: MARKS.unfavoured, key: 'unfavoured', lean: 'unfavoured', words: 'unfavoured' },
  [-2]: {
    text: STRONG_MARKS.unfavoured,
    key: 'strongUnfavoured',
    lean: 'unfavoured',
    words: 'strongly unfavoured',
  },
};

/**
 * An emptied slot's icon as it was made: blank, sized by the layout's CSS, its room kept. Never
 * `hidden`: base.css's `[hidden]` is `display: none !important`, so a desktop card lost the ball's
 * room and collapsed under its circle (2026-12-04).
 */
function blank(icon: HTMLCanvasElement): void {
  icon.removeAttribute('width');
  icon.removeAttribute('height');
  icon.removeAttribute('style');
}

export function createDraftTrays(byId: ReadonlyMap<string, BallDefinition>): DraftTrays {
  const root = element('div', 'draft-trays');
  const rows = (['a', 'b'] as const).map((side) => {
    const row = element('div', 'draft-tray');
    row.dataset['side'] = side;
    const name = element('span', 'draft-tray-name', TRAY_NAMES[side]);
    const list = element('ol', 'draft-tray-slots');
    list.setAttribute('aria-label', side === 'a' ? 'Your balls' : 'The bot’s balls');
    const slots = Array.from({ length: MOST_SLOTS }, () => {
      const item = element('li', 'draft-slot');
      const icon = element('canvas', 'draft-slot-icon');
      icon.setAttribute('aria-hidden', 'true');
      // Their row only: the chosen ball's mark under the slot, and "!" on a threat.
      const mark = element('span', 'draft-slot-mark');
      mark.setAttribute('aria-hidden', 'true');
      const danger = element('span', 'draft-slot-danger', '!');
      danger.setAttribute('aria-hidden', 'true');
      markSymbol(danger, 'danger');
      danger.hidden = true;
      // Its name, shown only on a desktop's cards (the slot's own label says it everywhere).
      const label = element('span', 'draft-slot-name');
      label.setAttribute('aria-hidden', 'true');
      item.append(icon, label, mark, danger);
      return { item, icon, label, mark, danger, shown: '' };
    });
    list.append(...slots.map(({ item }) => item));
    row.append(name, list);
    root.append(row);
    return { side, row, slots };
  });
  const line = element('p', 'draft-versus');
  line.setAttribute('aria-live', 'polite');
  root.append(line);

  const [desktop, beside] = [DESKTOP_LAYOUT, BESIDE_LAYOUT].map((query) =>
    typeof matchMedia === 'function' ? matchMedia(query) : undefined,
  );
  let redraw: (() => void) | undefined;
  // The icons' size follows the layout, as its CSS sizes the slots (drawn bigger, a ball spilled
  // out of a sideways phone's slot): redrawn when a window crosses from one layout to another.
  for (const query of [desktop, beside]) query?.addEventListener('change', () => redraw?.());

  return {
    element: root,
    update(balls, size, turn, names = TRAY_NAMES, hints) {
      redraw = () => {
        this.update(balls, size, turn, names, hints);
      };
      const iconPx =
        desktop?.matches === true
          ? CARD_ICON_PX
          : beside?.matches === true
            ? BESIDE_ICON_PX
            : SLOT_ICON_PX;
      root.style.setProperty('--draft-slots', String(size));
      setAttr(root, 'data-them', names === TRAY_NAMES ? 'bot' : 'friend');
      for (const { side, row, slots } of rows) {
        setAttr(row, 'data-turn', String(turn === side));
        slots.forEach((slot, index) => {
          slot.item.hidden = index >= size;
          const ball = byId.get(balls[side][index] ?? '');
          slot.item.classList.toggle('draft-slot-empty', ball === undefined);
          const versus = ball === undefined ? undefined : hints?.versus?.of.get(ball.id);
          const mark = side === 'b' && versus !== undefined ? MARK_OF[versus] : undefined;
          setText(slot.mark, mark?.text ?? '');
          setAttr(slot.mark, 'data-lean', mark?.lean ?? '');
          setAttr(slot.mark, 'data-level', versus === 2 || versus === -2 ? 'strong' : '');
          markSymbol(slot.mark, mark?.key);
          const beaten =
            ball === undefined || side !== 'b' ? undefined : hints?.threats.get(ball.id);
          setHidden(slot.danger, beaten === undefined);
          setAttr(slot.item, 'data-danger', String(beaten !== undefined));
          const chosen = hints?.versus?.name;
          const spoken =
            ball === undefined
              ? `Pick ${String(index + 1)}: not yet`
              : [
                  beaten === undefined ? ball.name : threatSpoken(ball.name, beaten),
                  ...(mark === undefined || chosen === undefined
                    ? []
                    : [`your ${chosen} ${mark.words}`]),
                ].join(', ');
          setAttr(slot.item, 'aria-label', spoken);
          setText(slot.label, ball?.name ?? `Pick ${String(index + 1)}`);
          // Drawn once per ball and size: a slot keeps its drawing until the draft starts again.
          const id = ball === undefined ? '' : `${ball.id}@${String(iconPx)}`;
          if (slot.shown !== id) {
            slot.shown = id;
            if (ball === undefined) blank(slot.icon);
            else drawBallIcon(slot.icon, ball, iconPx);
          }
        });
        const name = row.querySelector<HTMLElement>('.draft-tray-name');
        if (name !== null) setText(name, names[side]);
        const list = row.querySelector('ol');
        if (list !== null) {
          const theirs = names === TRAY_NAMES ? 'The bot’s balls' : `${names.b}’s balls`;
          setAttr(list, 'aria-label', side === 'a' ? 'Your balls' : theirs);
        }
      }
      setText(line, hints?.line ?? '');
    },
  };
}
