// A signed-in account's page closing tells the server at once (ADR 0099), so its friends see it go
// offline in seconds rather than after the online window: on `pagehide` (a tab closed, the page
// left, a reload), `POST /me/away` with `keepalive`, which outlives the page. The server keeps the
// player online for a short grace, so a reload that comes back within it shows nothing to friends.
//
// The player may have another tab of the game open: the closing tab says so on a BroadcastChannel,
// and each other tab, if it is being seen, reads the inbox shortly after (`echo`), which marks the
// player seen again once the away has landed. A hidden tab doesn't: its player isn't looking.

/** How long after another tab closed this one reads, so its seen mark lands after the away. */
export const LEAVE_ECHO_MS = 2_000;

const CHANNEL = 'ballbattle.leave';
const AWAY_URL = '/api/v1/me/away';

export interface LeaveBeaconHost {
  /** Whether this page is an account's, signed in now: only then is there anything to say. */
  readonly signedIn: () => boolean;
  /** Another tab of this player's closed: read within `ms` if this one is seen. */
  readonly echo: (ms: number) => void;
  /** Where `pagehide` fires: `window`, or a test's own. */
  readonly page: EventTarget;
  /** Sends the away (`POST /me/away` with `keepalive`); tests give their own. */
  readonly send?: () => Promise<unknown>;
}

const sendAway = (): Promise<unknown> =>
  fetch(AWAY_URL, { method: 'POST', keepalive: true, credentials: 'same-origin' });

/** Listens for this page closing, and for the player's other tabs closing. Answers a stop. */
export function watchLeaving(host: LeaveBeaconHost): () => void {
  const { page } = host;
  const send = host.send ?? sendAway;
  let channel: InstanceType<typeof BroadcastChannel> | undefined;
  try {
    channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = () => {
      if (host.signedIn()) host.echo(LEAVE_ECHO_MS);
    };
  } catch {
    // No BroadcastChannel: each tab's own reads keep the player seen soon enough.
  }
  const left = (): void => {
    if (!host.signedIn()) return;
    channel?.postMessage('left');
    // Best effort: a refused or lost request leaves the player online for the window, as before.
    void send().catch(() => undefined);
  };
  page.addEventListener('pagehide', left);
  return () => {
    page.removeEventListener('pagehide', left);
    channel?.close();
  };
}
