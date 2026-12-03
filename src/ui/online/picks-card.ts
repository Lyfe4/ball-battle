// "Your picks" on Profile (ADR 0024 addendum of 2026-11-29, ADR 0102): the share of rounds the
// player sent the favoured ball, in the record card's look (profile-record.ts). An account's comes
// with its record (`/me/record`'s `picks`, one total on every device) plus this device's bot rounds
// the server hasn't acknowledged yet; a guest's is this device's rounds against the bot. It asks the
// server nothing of its own. Until an account's record is read the card keeps its place, as the
// record's facts do: placeholder facts and its note's words, seen only after SKELETON_AFTER_MS.
import type { PickCounts } from '../../api/record.ts';
import {
  PICKS_EMPTY,
  PICKS_TITLE,
  picksFacts,
  picksNote,
  type PicksScope,
} from '../../screens/picks-text.ts';
import { element } from '../dom.ts';
import { SKELETON_AFTER_MS } from '../unseen.ts';

export interface PicksCard {
  readonly element: HTMLElement;
  /** Shows `counts`; undefined holds the card's place until they are known (the record's read). */
  show(counts: PickCounts | undefined, scope: PicksScope): void;
}

/** A note as long as a real one, held unseen in its place while the counts are read. */
const NOTE_WHILE_LOADING: PickCounts = { rounds: 2, favoured: 1 };

export function createPicksCard(): PicksCard {
  const root = element('section', 'friends-card profile-picks');
  const title = element('h2', 'friends-card-title', PICKS_TITLE);
  title.id = 'profile-picks-title';
  root.setAttribute('aria-labelledby', title.id);
  const facts = element('p', 'profile-facts');
  const note = element('p', 'friends-card-note');
  root.append(title, facts, note);

  function fact(label: string, value: HTMLElement | string): HTMLElement {
    const item = element('span', 'profile-fact');
    const shown = typeof value === 'string' ? element('span', 'profile-fact-value', value) : value;
    item.append(element('span', 'profile-fact-label', label), shown);
    return item;
  }

  function loading(scope: PicksScope): void {
    root.dataset['loading'] = '';
    root.setAttribute('aria-busy', 'true');
    facts.hidden = false;
    facts.dataset['loading'] = '';
    facts.replaceChildren(
      ...picksFacts(NOTE_WHILE_LOADING).map((one) =>
        fact(one.label, element('span', 'skeleton-block skeleton-line-short')),
      ),
    );
    note.textContent = picksNote(NOTE_WHILE_LOADING, scope);
    note.className = 'friends-card-note';
    window.setTimeout(() => {
      if (facts.dataset['loading'] !== undefined) facts.dataset['shown'] = '';
    }, SKELETON_AFTER_MS);
  }

  function show(counts: PickCounts | undefined, scope: PicksScope): void {
    if (counts === undefined) {
      loading(scope);
      return;
    }
    delete root.dataset['loading'];
    root.removeAttribute('aria-busy');
    delete facts.dataset['loading'];
    delete facts.dataset['shown'];
    const none = counts.rounds === 0;
    facts.hidden = none;
    facts.replaceChildren(
      ...(none ? [] : picksFacts(counts)).map((one) => fact(one.label, one.value)),
    );
    note.textContent = none ? PICKS_EMPTY : picksNote(counts, scope);
    note.className = none ? 'friends-card-text' : 'friends-card-note';
  }

  return { element: root, show };
}
