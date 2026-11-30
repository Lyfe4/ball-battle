// The draft's turn banner (2026-11-30): whose pick it is, impossible to miss on a phone or a PC. Big
// and sticky at the top of the page while the pool scrolls under it, in the player's pick colour
// (the second accent, the moment the player picks) when the pick is theirs, quiet with the waiting
// ball while the other side picks. Live, the seconds left and a bar beside the words, the warning
// colour for the last URGENT_SECONDS (on the player's pick the whole banner turns it). Pick for me
// sits in it on the player's pick, its room kept when hidden: nothing moves as the turn changes.
import { createTurnAlert, type TurnAlert } from '../../app/turn-alert.ts';
import { element, setAttr, setHidden, setText } from '../dom.ts';
import { URGENT_SECONDS } from '../draft-text.ts';
import { waitingBall } from '../waiting.ts';
import { PICK_FOR_ME } from './lineup-step.ts';

export interface DraftTurnState {
  /** Whose pick it is: the player's (`a`), the other side's, the coin in the air, or none left. */
  readonly turn: 'a' | 'b' | 'toss' | 'done';
  readonly line: string;
  /** Live: the seconds left on the pick due, and a whole pick's. */
  readonly clock?: { readonly seconds: number; readonly total: number };
  /** Pick for me is offered (the player's pick, with a ball to suggest). */
  readonly pickForMe: boolean;
}

export interface DraftTurn {
  readonly element: HTMLElement;
  show(state: DraftTurnState): void;
}

export function createDraftTurn(onPickForMe: () => void): DraftTurn {
  const root = element('div', 'draft-turn');
  const text = element('p', 'draft-turn-text');
  // A status, so a screen reader hears the turn change; the seconds are beside it, never in it.
  text.setAttribute('role', 'status');
  const seconds = element('span', 'draft-turn-seconds');
  const pickForMe = element(
    'button',
    'hud-button hud-button-compact draft-pick-for-me',
    PICK_FOR_ME,
  );
  pickForMe.type = 'button';
  pickForMe.addEventListener('click', onPickForMe);
  // Only drawn: the seconds say it in words.
  const bar = element('div', 'draft-turn-bar');
  bar.setAttribute('aria-hidden', 'true');
  const fill = element('div', 'draft-turn-fill');
  bar.append(fill);
  root.append(text, seconds, pickForMe, bar);
  /** The waiting ball, in the page only while they pick (other screens look for a wait's ball). */
  let thinking: HTMLElement | undefined;
  let width = '';

  return {
    element: root,
    show(state) {
      const { turn, clock } = state;
      setAttr(root, 'data-turn', turn);
      setAttr(root, 'data-clock', String(clock !== undefined));
      const picking = turn === 'a' || turn === 'b';
      const urgent = picking && clock !== undefined && clock.seconds <= URGENT_SECONDS;
      setAttr(root, 'data-urgent', String(urgent));
      setText(text, state.line);
      const waits = turn === 'b';
      if (waits && thinking === undefined) {
        thinking = waitingBall('small');
        root.prepend(thinking);
      } else if (!waits && thinking !== undefined) {
        thinking.remove();
        thinking = undefined;
      }
      setHidden(pickForMe, !state.pickForMe);
      // The seconds and the bar only while a pick runs (not over the coin): their room is kept.
      const counting = picking && clock !== undefined;
      setText(seconds, counting ? `${String(clock.seconds)} s` : '');
      const left = counting ? Math.max(0, Math.min(1, clock.seconds / clock.total)) : 0;
      const scale = (Math.round(left * 1000) / 1000).toString();
      if (scale !== width) {
        width = scale;
        fill.style.transform = `scaleX(${scale})`;
      }
    },
  };
}

/** The turn alert on this page: the game's sound, the device's buzz where it has one. */
export function pageTurnAlert(cue: () => void, reducedMotion: () => boolean): TurnAlert {
  // Not in every browser (Safari has none): looked up, never assumed.
  const device = navigator as Partial<Pick<Navigator, 'vibrate'>>;
  const buzz = device.vibrate?.bind(navigator);
  return createTurnAlert({
    document,
    cue,
    reducedMotion,
    ...(buzz === undefined
      ? {}
      : {
          vibrate: (pattern: readonly number[]) => {
            buzz([...pattern]);
          },
        }),
  });
}
