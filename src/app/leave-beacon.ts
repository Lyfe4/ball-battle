// A signed-in account's page closing tells the server at once (ADR 0099), so its friends see it go
// offline in seconds rather than after the online window: on `pagehide` (a tab closed, the page
// left, a reload), `POST /me/away` with `keepalive`, which outlives the page. The server keeps the
// player online for a short grace, so a reload that comes back within it shows nothing to friends,
// and pokes the player's own other pages (another tab, another device), which read their inbox and
// so keep the player online.

const AWAY_URL = '/api/v1/me/away';

export interface LeaveBeaconHost {
  /** Whether this page is an account's, signed in now: only then is there anything to say. */
  readonly signedIn: () => boolean;
  /** Where `pagehide` fires: `window`, or a test's own. */
  readonly page: EventTarget;
  /** Sends the away (`POST /me/away` with `keepalive`); tests give their own. */
  readonly send?: () => Promise<unknown>;
}

const sendAway = (): Promise<unknown> =>
  fetch(AWAY_URL, { method: 'POST', keepalive: true, credentials: 'same-origin' });

/** Listens for this page closing. Answers a stop. */
export function watchLeaving(host: LeaveBeaconHost): () => void {
  const { page } = host;
  const send = host.send ?? sendAway;
  const left = (): void => {
    if (!host.signedIn()) return;
    // Best effort: a refused or lost request leaves the player online for the window, as before.
    void send().catch(() => undefined);
  };
  page.addEventListener('pagehide', left);
  return () => {
    page.removeEventListener('pagehide', left);
  };
}
