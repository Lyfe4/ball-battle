// The inbox's one answer on the page's own parts (ADR 0081): the Friends tab's badge, what waits on
// the player. Play shows nothing social (ADR 0086): no strip. Nothing (signed out, a guest,
// accounts off): no badge.
import type { InboxResponse } from '../api/friends.ts';

/** What waits on the player, for the Friends tab's badge: turns, challenges and friend requests. */
export function waitingCount(inbox: InboxResponse): number {
  return inbox.turns.length + inbox.invites.length + inbox.requests;
}

export function inboxViews(shell: {
  waiting(count: number): void;
}): (inbox: InboxResponse | undefined) => void {
  return (inbox) => {
    shell.waiting(inbox === undefined ? 0 : waitingCount(inbox));
  };
}
