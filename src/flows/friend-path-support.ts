// The one vs Friend path's page flows (ADR 0089 and its addendum of 2026-11-27), signed in with
// friends: the fake API (who, the inbox, challenges and their lobby) and the who sheet's parts.
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { ACCOUNT_STORAGE_KEY } from '../app/online-device.ts';
import { until, visible } from './page-support.ts';
import { onScreen } from './shell-routes-support.ts';

export const KEYS = [
  ACCOUNT_STORAGE_KEY,
  'ballbattle.online.guest',
  'ballbattle.online.adult',
  'ballbattle.playOpponent',
  'ballbattle.friendPick',
  'ballbattle.friendTurns',
];
export const TOKEN = 'AbCdEfGhIjKlMnOpQrStUv';
export const FRIENDS = [
  { id: 'f-1', name: 'Robin', status: 'online' },
  { id: 'f-2', name: 'Jo', status: 'offline' },
  { id: 'f-3', name: 'Mina', status: 'in_a_match' },
  { id: 'f-4', name: 'Kai', status: 'offline' },
  { id: 'f-5', name: 'Noor', status: 'offline' },
];
export const ME = { name: 'sam_k', account: true, username: 'sam_k' };
export const INBOX = { friends: FRIENDS, requests: 0, invites: [], turns: [] };

/** The page's API: who, the inbox, challenges sent (to a friend or anyone) and their lobby. */
export function fakeServer(asked: string[]): void {
  let invitee: string | null | undefined;
  let cancelled = false;
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input, location.href);
    const method = init?.method ?? 'GET';
    const path = url.pathname.replace('/api/v1/', '');
    const body = typeof init?.body === 'string' ? init.body : '';
    if (path !== 'me/inbox' && path !== 'me/match') asked.push(`${method} ${path} ${body}`.trim());
    const json = (status: number, answer: unknown) =>
      Promise.resolve(
        new Response(JSON.stringify(answer), {
          status,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    if (path === 'me') return json(200, ME);
    if (path === 'me/inbox') return json(200, INBOX);
    // Home's way back: the waiting challenge while it is out and not cancelled.
    if (path === 'me/match') {
      const out = invitee !== undefined && !cancelled;
      return json(200, {
        match: out
          ? { kind: 'lobby', token: TOKEN, format: 'reveal', bestOf: 3, invitee, stopsInMs: 60_000 }
          : null,
      });
    }
    if (path === 'friends') {
      return json(200, {
        code: '7KQ2M9XD',
        friends: FRIENDS,
        incoming: [],
        outgoing: [],
        blocked: [],
      });
    }
    if (method === 'POST' && path === 'challenges') {
      const sent = JSON.parse(body) as { friend?: string };
      invitee = FRIENDS.find((one) => one.id === sent.friend)?.name ?? null;
      cancelled = false;
      return json(201, {
        token: TOKEN,
        format: 'reveal',
        bestOf: 3,
        expiresAt: '2026-12-01T00:00:00Z',
      });
    }
    if (path === `challenges/${TOKEN}` || path === `challenges/${TOKEN}/cancel`) {
      if (method === 'POST') cancelled = true;
      return json(200, {
        format: 'reveal',
        bestOf: 3,
        from: 'sam_k',
        status: cancelled ? 'stopped' : 'yours',
        seriesId: null,
        startId: null,
        live: true,
        own: true,
        invitee: invitee ?? null,
        declined: false,
        superseded: false,
        blocked: null,
      });
    }
    return json(404, { error: { code: 'not_found', message: 'No server in this test' } });
  });
}

export const sheet = () => document.querySelector<HTMLDialogElement>('dialog.who-sheet');
export const row = (name: string) => {
  const found = [...(sheet()?.querySelectorAll<HTMLButtonElement>('.who-row') ?? [])].find(
    (node) => node.querySelector('.friends-name')?.textContent === name,
  );
  if (found === undefined) throw new Error(`No "${name}" in the sheet`);
  return found;
};
export const sendButton = () => {
  const found = sheet()?.querySelector<HTMLButtonElement>('.who-sheet-send');
  if (found == null) throw new Error('No send button');
  return found;
};
export const names = () =>
  [...(sheet()?.querySelectorAll('.who-row .friends-name') ?? [])].map((n) => n.textContent);
export const play = () => {
  // Play itself: "Back to your lobby" wears the same look in Play's place while a lobby waits.
  const found = visible('.home-play-row .home-play')[0];
  if (found === undefined) throw new Error('No Play');
  return found;
};
export const boxSays = () => [
  visible('.play-box-who')[0]?.textContent,
  visible('.play-box-rules')[0]?.textContent,
];
export const sentPosts = (asked: readonly string[]) =>
  asked.filter((line) => line.startsWith('POST challenges '));
export async function openSheet(): Promise<void> {
  // Play shows in its row (never a stale "Back to your lobby" after a cancel).
  await until(() => visible('.home-play-row .home-play').length > 0, 2_000, 'Play', false);
  await userEvent.click(play());
  await until(() => sheet()?.open === true, 5_000, 'the sheet', false);
  await until(() => names().length > 1, 5_000, 'friends', false);
}
export async function waitingFor(who: string): Promise<void> {
  await onScreen('challenge');
  await until(
    () => visible('.waiting-title-text').some((node) => node.textContent === who),
    5_000,
    `the waiting screen, "${who}"`,
    false,
  );
}
