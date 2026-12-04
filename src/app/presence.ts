// An account page's presence (ADR 0099, addendum of 2026-12-02): what its friends see as Online.
//
// - Visible: heard from at least every PRESENCE_PING_MS. Any answered request of the page's own
//   counts (the server marks the player seen on every authenticated request); only when none
//   counted does the page send `POST /me/seen`, a single cheap statement. And only while someone
//   can see it (ADR 0103): a friend online, as the inbox's last answer says (`watched`). With none,
//   presence has no reader: a friend coming online pokes every friend whose page was heard from
//   within the reachable window (the inbox's 300 s safety read keeps it), whose read marks them
//   seen and pokes back, so both see each other within a read or two and pinging starts.
// - Hidden: nothing runs. The page says so once (`POST /me/away?why=hidden`): offline
//   HIDDEN_GRACE_MS later unless it shows again. Shown again: the inbox's catch-up read marks it
//   seen at once; a ping follows only if that read didn't get through.
// - Closing (`pagehide`): `POST /me/away`, offline LEAVE_GRACE_MS later unless it reloads.
//
// The away requests are best effort: Chromium drops them when a whole (private) window closes,
// Safari when a tab closes. The short online window, not the away, is what makes a page that
// stopped talking read as offline. They are `fetch` with `keepalive`, never `sendBeacon`: the site's
// `Referrer-Policy: no-referrer` makes a beacon (a no-cors request) carry `Origin: null`, which the
// server's CSRF check refuses; a same-origin CORS-mode fetch always carries its Origin.
import { PRESENCE_PING_MS, SEEN_WRITE_MS, type FriendEntry } from '../api/friends.ts';

const AWAY_URL = '/api/v1/me/away';

/**
 * An answer counts as a write only this long after the last one that did: the server writes past
 * SEEN_WRITE_MS by its own clock, and the margin covers how much later one answer took than another.
 */
export const COUNTED_GAP_MS = SEEN_WRITE_MS + 3_000;
/** Shown again or signed in, a ping waits this long for the inbox's read, which also counts. */
export const SHOWN_WAIT_MS = 3_000;

export type AwayWhy = 'left' | 'hidden';

/** Whether a friend is online to see this player's presence: any status but offline. */
export function friendOnline(friends: readonly Pick<FriendEntry, 'status'>[]): boolean {
  return friends.some((friend) => friend.status !== undefined && friend.status !== 'offline');
}

/** Every route marks the player seen (`sessionOf`) but sign-in's, which a ping must not wait on. */
export function marksSeen(url: string): boolean {
  return url.startsWith('/api/v1/') && !url.startsWith('/api/v1/auth/');
}

/** The request that says the page closed or was hidden: kept alive past the page, never read. */
export function awayRequest(why: AwayWhy): { readonly url: string; readonly init: RequestInit } {
  return {
    url: why === 'hidden' ? `${AWAY_URL}?why=hidden` : AWAY_URL,
    init: { method: 'POST', keepalive: true, credentials: 'same-origin' },
  };
}

const sendAway = (why: AwayWhy): void => {
  const { url, init } = awayRequest(why);
  // Best effort: a refused or lost request leaves the player online for the window, as before.
  void fetch(url, init).catch(() => undefined);
};

export interface PresenceHost {
  /** Whether this page is an account's, signed in now: only then is there anything to say. */
  readonly signedIn: () => boolean;
  /** `document.hidden`. */
  readonly hidden: () => boolean;
  /** Where `pagehide` and `pageshow` fire: `window`. */
  readonly page: EventTarget;
  /** Where `visibilitychange` fires: `document`. */
  readonly doc: EventTarget;
  /** Sends the ping (`POST /me/seen`); answers whether it got through. */
  readonly ping: () => Promise<boolean>;
  /** Says the page closed or was hidden; tests give their own. */
  readonly away?: (why: AwayWhy) => void;
  readonly setTimer: (run: () => void, ms: number) => number;
  readonly clearTimer: (id: number) => void;
  /** The time now, in ms (`Date.now`); tests give their own. */
  readonly now?: () => number;
}

export interface Presence {
  /** An API request of the page's was answered (its URL): the player was heard from, if it counts. */
  heard(url?: string): void;
  /** Signed in or out: keep time, or stop. Whether anyone watches is unknown again (so yes). */
  update(): void;
  /**
   * Whether a friend is online to see it (the inbox's answer, `friendOnline`): pings run only then.
   * Unknown (no answer yet) counts as yes.
   */
  watched(yes: boolean): void;
}

export function watchPresence(host: PresenceHost): Presence {
  const now = host.now ?? Date.now;
  const away = host.away ?? sendAway;
  /** When an answer last counted as a write. */
  let counted = -Infinity;
  /** When the last ping went out: one lost is tried again a whole interval after it, not after its answer. */
  let pinged = -Infinity;
  let timer: number | undefined;
  let busy = false;
  /** A friend online to see it, by the inbox's last answer; unknown is yes. */
  let watching = true;

  const active = (): boolean => host.signedIn() && !host.hidden() && watching;
  const clear = (): void => {
    if (timer !== undefined) host.clearTimer(timer);
    timer = undefined;
  };
  /** Keeps time for the next ping, no sooner than `earliest`. */
  const schedule = (earliest = now()): void => {
    clear();
    if (!active() || busy) return;
    const due = Math.max(counted, pinged) + PRESENCE_PING_MS;
    timer = host.setTimer(
      () => {
        timer = undefined;
        void ping();
      },
      Math.max(due, earliest) - now(),
    );
  };
  async function ping(): Promise<void> {
    if (!active()) return;
    busy = true;
    pinged = now();
    try {
      // Its answer counts through `heard`, as every request's does.
      await host.ping();
    } finally {
      busy = false;
      schedule();
    }
  }

  host.doc.addEventListener('visibilitychange', () => {
    if (!host.signedIn()) return;
    if (host.hidden()) {
      clear();
      away('hidden');
    } else {
      schedule(now() + SHOWN_WAIT_MS);
    }
  });
  host.page.addEventListener('pagehide', () => {
    clear();
    if (host.signedIn()) away('left');
  });
  // Back from the back-forward cache: as if shown again.
  host.page.addEventListener('pageshow', (event) => {
    if ((event as Event & { readonly persisted?: boolean }).persisted === true)
      schedule(now() + SHOWN_WAIT_MS);
  });

  return {
    heard(url) {
      if (url !== undefined && !marksSeen(url)) return;
      const at = now();
      if (at - counted < COUNTED_GAP_MS) return;
      counted = at;
      schedule();
    },
    update() {
      // Signed in just now: the page's first reads are on their way and count; a ping only if not.
      watching = true;
      schedule(now() + SHOWN_WAIT_MS);
    },
    watched(yes) {
      if (watching === yes) return;
      watching = yes;
      // A friend came online: on the usual time from the last answer (which was the inbox's read).
      if (yes) schedule();
      else clear();
    },
  };
}
