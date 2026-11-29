// A person's disc (ADR 0086): their initial, ringed in their status's colour (friends-section.css).
// Its own module, so the waiting card (waiting.ts), which the draft against the bot shows from the
// first script, doesn't bring a friend's whole sheet with it.
import type { FriendEntry } from '../../api/friends.ts';
import { element } from '../dom.ts';

/** The person's disc, at a row's or a sheet's size. */
export function personDisc(person: FriendEntry, size: 'row' | 'sheet'): HTMLElement {
  const disc = element('span', `friends-disc friends-disc-${size}`, person.name.slice(0, 1));
  disc.setAttribute('aria-hidden', 'true');
  if (person.status !== undefined) disc.dataset['status'] = person.status;
  return disc;
}
