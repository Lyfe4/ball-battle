// "Your picks" on Profile (ADR 0024 addendum of 2026-11-29, ADR 0102): the share of rounds the
// player sent the favoured ball, in the record card's look (profile-record.ts). An account's comes
// with its record (`/me/record`'s `picks`, one total on every device) plus this device's bot rounds
// the server hasn't acknowledged yet; a guest's is this device's rounds against the bot. It asks the
// server nothing of its own. Until an account's record is read the card keeps its place, drawn as a
// real one with placeholder numbers and its note unseen, the whole card seen only after
// SKELETON_AFTER_MS (unseenAtFirst), so nothing below it moves when the numbers come.
import type { PickCounts } from '../../api/record.ts';
import {
  PICKS_EMPTY,
  PICKS_TITLE,
  picksFacts,
  picksNote,
  type PicksScope,
} from '../../screens/picks-text.ts';
import { element } from '../dom.ts';
import { unseenAtFirst } from '../unseen.ts';

export interface PicksCard {
  readonly element: HTMLElement;
  /** Shows `counts`; undefined holds the card's place until they are known (the record's read). */
  show(counts: PickCounts | undefined, scope: PicksScope): void;
}

export function createPicksCard(): PicksCard {
  const root = element('section', 'friends-card profile-picks');
  const title = element('h2', 'friends-card-title', PICKS_TITLE);
  title.id = 'profile-picks-title';
  root.setAttribute('aria-labelledby', title.id);
  const facts = element('p', 'profile-facts');
  const note = element('p', 'friends-card-note');
  root.append(title, facts, note);

  function show(known: PickCounts | undefined, scope: PicksScope): void {
    const loading = known === undefined;
    // A card as long as a real one while loading: two facts and a note of the same words.
    const counts = known ?? { rounds: 2, favoured: 1 };
    root.toggleAttribute('data-loading', loading);
    // Its placeholder words are no one's numbers: read to no one until the real ones come.
    if (loading) {
      unseenAtFirst(root);
      root.setAttribute('aria-hidden', 'true');
    } else {
      delete root.dataset['unseen'];
      root.removeAttribute('aria-hidden');
    }
    const none = counts.rounds === 0;
    facts.hidden = none;
    facts.replaceChildren(
      ...(none ? [] : picksFacts(counts)).map((fact) => {
        const item = element('span', 'profile-fact');
        item.append(
          element('span', 'profile-fact-label', fact.label),
          element(
            'span',
            loading ? 'skeleton-block skeleton-line-short' : 'profile-fact-value',
            loading ? '' : fact.value,
          ),
        );
        return item;
      }),
    );
    note.textContent = none ? PICKS_EMPTY : picksNote(counts, scope);
    note.className = none ? 'friends-card-text' : 'friends-card-note';
  }

  return { element: root, show };
}
