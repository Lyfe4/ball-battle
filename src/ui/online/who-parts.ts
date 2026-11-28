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
