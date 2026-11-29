// The draft's two trays (ADR 0095): your balls and the bot's (or the friend's, live), a row each, every slot a small
// drawing of the ball taken (empty until then), so both sides' picks are in view while the pool is
// read. The side whose turn it is wears the chosen look on its row's name. Read-only: a drafted
// ball is never given back.
import { drawBallIcon } from '../../render/ball-icon.ts';
import type { Side } from '../../sim/series.ts';
import type { BallDefinition } from '../../sim/types.ts';
import { element, setAttr, setText } from '../dom.ts';
import { TRAY_NAMES } from '../draft-text.ts';

const SLOT_ICON_PX = 30;
/** Enough slots for the biggest draft (ranked's 8); a smaller one hides the rest. */
const MOST_SLOTS = 8;

export interface DraftTrays {
  readonly element: HTMLElement;
  /** Shows each side's balls in `size` slots, the side due to pick marked, each row named. */
  update(
    balls: Readonly<Record<Side, readonly string[]>>,
    size: number,
    turn: Side | undefined,
    names?: Readonly<Record<Side, string>>,
  ): void;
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
      item.append(icon);
      return { item, icon, shown: '' };
    });
    list.append(...slots.map(({ item }) => item));
    row.append(name, list);
    root.append(row);
    return { side, row, slots };
  });

  return {
    element: root,
    update(balls, size, turn, names = TRAY_NAMES) {
      root.style.setProperty('--draft-slots', String(size));
      setAttr(root, 'data-them', names === TRAY_NAMES ? 'bot' : 'friend');
      for (const { side, row, slots } of rows) {
        setAttr(row, 'data-turn', String(turn === side));
        slots.forEach((slot, index) => {
          slot.item.hidden = index >= size;
          const ball = byId.get(balls[side][index] ?? '');
          slot.item.classList.toggle('draft-slot-empty', ball === undefined);
          setAttr(
            slot.item,
            'aria-label',
            ball === undefined ? `Pick ${String(index + 1)}: not yet` : ball.name,
          );
          // Drawn once per ball: a slot keeps its drawing until the draft starts again.
          const id = ball?.id ?? '';
          if (slot.shown !== id) {
            slot.shown = id;
            slot.icon.hidden = ball === undefined;
            if (ball !== undefined) drawBallIcon(slot.icon, ball, SLOT_ICON_PX);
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
    },
  };
}
