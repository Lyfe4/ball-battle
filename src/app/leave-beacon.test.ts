// A signed-in account's page closing sends the away once and tells its other tabs, which read soon
// after if seen (ADR 0099); a page that isn't an account's says nothing.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LEAVE_ECHO_MS, watchLeaving } from './leave-beacon.ts';

const stops: (() => void)[] = [];
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

function tab(signedIn: boolean) {
  const page = new EventTarget();
  const sent = vi.fn(() => Promise.resolve());
  const echoes: number[] = [];
  stops.push(
    watchLeaving({
      signedIn: () => signedIn,
      echo: (ms) => echoes.push(ms),
      page,
      send: sent,
    }),
  );
  return { close: () => page.dispatchEvent(new Event('pagehide')), sent, echoes };
}

/** BroadcastChannel delivers on a later turn. */
const delivered = () => new Promise((resolve) => setTimeout(resolve, 20));

describe('the leave beacon', () => {
  it('sends the away when a signed-in page closes, and the other tab reads soon after', async () => {
    const closing = tab(true);
    const other = tab(true);
    closing.close();
    await delivered();
    expect(closing.sent).toHaveBeenCalledTimes(1);
    expect(other.sent).not.toHaveBeenCalled();
    expect(other.echoes).toStrictEqual([LEAVE_ECHO_MS]);
    expect(closing.echoes, 'a tab never hears its own').toStrictEqual([]);
  });

  it('says nothing for a page that is not signed in to an account', async () => {
    const closing = tab(false);
    const other = tab(true);
    closing.close();
    await delivered();
    expect(closing.sent).not.toHaveBeenCalled();
    expect(other.echoes).toStrictEqual([]);
  });

  it('keeps quiet when the away fails: the window still ends it', async () => {
    const page = new EventTarget();
    const send = vi.fn(() => Promise.reject(new Error('offline')));
    stops.push(watchLeaving({ signedIn: () => true, echo: () => undefined, page, send }));
    expect(() => page.dispatchEvent(new Event('pagehide'))).not.toThrow();
    await delivered();
    expect(send).toHaveBeenCalledTimes(1);
  });
});
