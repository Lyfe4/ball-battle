// "Your picks" on Profile (ADR 0024 addendum of 2026-11-29): the share of rounds this device's player
// sent the favoured ball, in the record card's look (profile-record.ts), read from this device's
// tally (pick-tally.ts) each time Profile opens. It asks the server nothing.
import { pickTally, type TallyStorage } from '../../app/pick-tally.ts';
import { PICKS_EMPTY, PICKS_TITLE, picksFacts, picksNote } from '../../screens/picks-text.ts';
import { element } from '../dom.ts';

export interface PicksCard {
  readonly element: HTMLElement;
  /** Reads the tally again: Profile calls it as it opens. */
  refresh(): void;
}

export function createPicksCard(storage: TallyStorage): PicksCard {
  const root = element('section', 'friends-card profile-picks');
  const title = element('h2', 'friends-card-title', PICKS_TITLE);
  title.id = 'profile-picks-title';
  root.setAttribute('aria-labelledby', title.id);
  const facts = element('p', 'profile-facts');
  const note = element('p', 'friends-card-note');
  root.append(title, facts, note);

  function refresh(): void {
    const tally = pickTally(storage);
    facts.hidden = tally.rounds === 0;
    facts.replaceChildren(
      ...(tally.rounds === 0 ? [] : picksFacts(tally)).map((fact) => {
        const item = element('span', 'profile-fact');
        item.append(
          element('span', 'profile-fact-label', fact.label),
          element('span', 'profile-fact-value', fact.value),
        );
        return item;
      }),
    );
    note.textContent = tally.rounds === 0 ? PICKS_EMPTY : picksNote(tally);
    note.className = tally.rounds === 0 ? 'friends-card-text' : 'friends-card-note';
  }

  refresh();
  return { element: root, refresh };
}
