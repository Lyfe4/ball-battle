// "Who do you want to play?" mounted on its own for its tests (who-sheet*.browser.test.ts): friends in
// each status, a host that records what it was asked, and the sheet's parts as shown.
import type { FriendEntry } from '../../api/friends.ts';
import type { FriendSetup } from '../../app/modes.ts';
import type { WhoPick } from '../../screens/who-text.ts';
import type { InGame } from '../../screens/friends-text.ts';
import { createWhoSheet } from './who-sheet.ts';

export const LIVE = { format: 'reveal', bestOf: 3, turns: false } as const;
export const friend = (name: string, status: NonNullable<FriendEntry['status']>): FriendEntry => ({
  id: `f-${name}`,
  name,
  status,
});
export const SOME = [
  friend('Robin', 'online'),
  friend('Jo', 'online'),
  friend('Mina', 'in_a_match'),
  friend('Lukasz', 'offline'),
  friend('Priya', 'offline'),
];

/**
 * The sheet with a send that answers `answer` (a failure line, or moving on) when let go; `game`,
 * the live game the player is in (Back to it answers `stillThere`).
 */
export function mount(turns = true, state: { game?: InGame; stillThere?: boolean } = {}) {
  const sent: string[] = [];
  let finish: ((line: string | undefined) => void) | undefined;
  const wants: (() => boolean)[] = [];
  /** What to play as Change opened it: the rules it opened on, and its way to change them. */
  const changes: { setup: FriendSetup; changed: (next: FriendSetup) => void }[] = [];
  const sheet = createWhoSheet({
    turns,
    send: (pick: WhoPick, _setup, moving, wanted) => {
      wants.push(wanted);
      sent.push(pick.kind === 'link' ? 'link' : `${pick.how} ${pick.friend.name}`);
      return new Promise((resolve) => {
        finish = (line) => {
          if (line === undefined) moving();
          resolve(line);
        };
      });
    },
    addFriend: () => sent.push('add'),
    changeRules: (setup, changed) => {
      changes.push({ setup, changed });
    },
    inGame: () => state.game,
    backToGame: () => {
      sent.push('back');
      if (state.stillThere === false) delete state.game;
      return Promise.resolve(state.stillThere !== false);
    },
  });
  const answer = async (line?: string) => {
    finish?.(line);
    // The busy button lets go once the request settles.
    await new Promise((resolve) => setTimeout(resolve, 0));
  };
  return { sheet, sent, answer, wants, changes };
}

export const dialog = () => document.querySelector<HTMLDialogElement>('dialog.who-sheet');
export const shown = (selector: string) =>
  [...(dialog()?.querySelectorAll<HTMLElement>(selector) ?? [])].filter(
    (node) => node.closest('[hidden]') === null && node.getClientRects().length > 0,
  );
export const texts = (selector: string) => shown(selector).map((node) => node.textContent.trim());
export const row = (name: string) => {
  const found = shown('.who-row').find(
    (node) => node.querySelector('.friends-name')?.textContent === name,
  );
  if (found === undefined) throw new Error(`No row for ${name}`);
  return found;
};
export const sendButton = () => {
  const found = dialog()?.querySelector<HTMLButtonElement>('.who-sheet-send');
  if (found == null) throw new Error('No send button');
  return found;
};
export const checked = () =>
  shown('.who-row[aria-checked="true"] .friends-name').map((node) => node.textContent);
