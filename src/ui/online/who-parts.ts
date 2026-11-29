// The parts of "Who do you want to play?" (who-sheet.ts) that hold no state of the sheet's: the
// rules line with Change beside it (ADR 0089 addendum of 2026-11-29), and one row to pick.
import type { FriendSetup } from '../../app/modes.ts';
import { CHANGE_RULES, changeSpoken, rulesLine } from '../../screens/who-text.ts';
import { element, setText } from '../dom.ts';

export interface WhoMode {
  readonly element: HTMLElement;
  /** Says `setup`, in the line and in Change's name. */
  show(setup: FriendSetup): void;
}

/** The rules it sends on, and Change beside them (compact, its tap target still 48 px). */
export function createWhoMode(onChange: () => void): WhoMode {
  const mode = element('div', 'who-sheet-mode');
  const rules = element('p', 'who-sheet-rules');
  const change = element('button', 'hud-button hud-button-compact who-sheet-change', CHANGE_RULES);
  change.type = 'button';
  change.setAttribute('aria-haspopup', 'dialog');
  change.addEventListener('click', onChange);
  mode.append(rules, change);
  return {
    element: mode,
    show(setup) {
      setText(rules, rulesLine(setup));
      change.setAttribute('aria-label', changeSpoken(setup));
    },
  };
}

export interface WhoNote {
  readonly element: HTMLElement;
  /**
   * Says `text`, or nothing; `button` is described by it. `room`: it may say something (a build that
   * plays by turns), so its line is kept whether it says or not.
   */
  show(text: string | undefined, button: HTMLElement, room: boolean): void;
}

/**
 * The line above the one button that says why Live became by turns: in the caption style, its room
 * kept so a pick or a change of rules never moves the sheet, its words fading in and out on the
 * motion tokens (who-sheet.css), read with the button.
 */
export function createWhoNote(id: string): WhoNote {
  const note = element('div', 'who-sheet-note');
  const words = element('p', 'action-hint who-sheet-note-text');
  words.id = id;
  note.append(words);
  return {
    element: note,
    show(said, button, room) {
      const text = room ? said : undefined;
      const open = text !== undefined;
      note.toggleAttribute('data-room', room);
      // The words stay while they fade, so they never blink out first.
      if (open) setText(words, text);
      note.toggleAttribute('data-open', open);
      note.setAttribute('aria-hidden', String(!open));
      if (open) button.setAttribute('aria-describedby', id);
      else button.removeAttribute('aria-describedby');
    },
  };
}

/** One row: a radio in the look of a chosen option, its disc, name and line; no `onPick`, quiet. */
export function whoRow(
  key: string,
  text: { readonly name: string; readonly line: string },
  disc: HTMLElement,
  picked: boolean,
  onPick?: () => void,
): HTMLElement {
  const button = element('button', 'who-row choice');
  button.type = 'button';
  button.dataset['who'] = key;
  button.setAttribute('role', 'radio');
  button.setAttribute('aria-checked', String(picked));
  button.setAttribute('aria-label', `${text.name}: ${text.line}`);
  const words = element('span', 'friends-words');
  words.append(
    element('span', 'friends-name', text.name),
    element('span', 'friends-status', text.line),
  );
  button.append(disc, words);
  if (onPick === undefined) button.setAttribute('aria-disabled', 'true');
  button.addEventListener('click', () => onPick?.());
  return button;
}
