// The incoming banner's inbox watch over a fake inbox, for its tests (inbox-watch.browser.test.ts,
// inbox-accept.browser.test.ts): the watch, its host's record, and the page's parts.
import { vi } from 'vitest';
import type { InboxResponse } from '../api/friends.ts';
import { waitingCount } from './friends-text.ts';
import { createInboxWatch, INVITE_FOLD_MS } from './inbox-watch.ts';

export const TOKEN = 'AbCdEfGhIjKlMnOpQrStUv';
export const INBOX: InboxResponse = {
  friends: [{ id: 'f-1', name: 'Sam_R', status: 'online' }],
  requests: 0,
  invites: [
    { token: TOKEN, from: 'Sam_R', friend: 'f-1', format: 'reveal', bestOf: 3, live: true },
  ],
  turns: [],
};

export function watch(busy = false, foldMs = INVITE_FOLD_MS, first = INBOX) {
  const sent: string[] = [];
  let inbox = first;
  let friendsShown = false;
  const badgeNode = document.createElement('span');
  badgeNode.className = 'tab-bar-badge';
  badgeNode.textContent = '1';
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const path = new URL(url, location.href).pathname;
    sent.push(`${init?.method ?? 'GET'} ${path}`);
    if (path === '/api/v1/me/inbox') {
      return Promise.resolve(
        new Response(JSON.stringify(inbox), { headers: { 'Content-Type': 'application/json' } }),
      );
    }
    // Presence (a ping, a page hidden or closing, ADR 0099) changes nothing the inbox holds.
    if (path === '/api/v1/me/seen' || path === '/api/v1/me/away') {
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    inbox = { ...inbox, invites: [] };
    return Promise.resolve(new Response(null, { status: 204 }));
  });
  const root = document.createElement('div');
  document.body.replaceChildren(root, badgeNode);
  const went: string[] = [];
  const seen: string[] = [];
  /** What the badge would count, after each answer handed on. */
  const badge: number[] = [];
  let calm = !busy;
  /** A slow accept: open answers only when let go, with why not (a line) or nothing. */
  let slow = false;
  let letGo: ((line?: string) => void) | undefined;
  const inboxWatch = createInboxWatch(
    root,
    {
      open: (token, live) => {
        went.push(live ? token : `${token} by turns`);
        if (!slow) return Promise.resolve(undefined);
        return new Promise<string | undefined>((resolve) => {
          letGo = resolve;
        });
      },
      calm: () => calm,
      onFriends: () => friendsShown,
      badge: () => badgeNode,
      expecting: () => false,
      inbox: (answer) => {
        badge.push(answer === undefined ? 0 : waitingCount(answer));
        if (answer !== undefined) {
          seen.push(answer.friends.map((f) => `${f.name} ${f.status ?? ''}`).join());
        }
      },
    },
    foldMs,
  );
  return {
    inboxWatch,
    root,
    sent,
    went,
    seen,
    badge,
    badgeNode,
    setBusy: (value: boolean) => {
      calm = !value;
    },
    setFriends: (value: boolean) => {
      friendsShown = value;
    },
    /** Accepts answer only when `finish` lets them go. */
    slowAccept: () => {
      slow = true;
    },
    finish: async (line?: string) => {
      letGo?.(line);
      await new Promise((resolve) => setTimeout(resolve, 0));
    },
    /** The next inbox answer. */
    answer: (next: InboxResponse) => {
      inbox = next;
    },
  };
}

export const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The page hidden or seen again, as a phone face down and back. */
export function hide(hidden: boolean): void {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
  document.dispatchEvent(new Event('visibilitychange'));
}

export const until = async (check: () => boolean, what: string) => {
  const end = Date.now() + 3000;
  while (!check()) {
    if (Date.now() > end) throw new Error(`Timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};
export const press = (root: HTMLElement, text: string) => {
  [...root.querySelectorAll<HTMLButtonElement>('button')]
    .find(
      (button) =>
        (button.textContent === text || button.getAttribute('aria-label') === text) &&
        !button.hidden,
    )
    ?.click();
};
export const words = (root: HTMLElement) =>
  [root.querySelector('.incoming-title'), root.querySelector('.incoming-line')].map(
    (node) => node?.textContent,
  );
export const shown = (root: HTMLElement) => root.isConnected && !root.hidden;
