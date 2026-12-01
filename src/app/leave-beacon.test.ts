// A signed-in account's page closing sends the away once (ADR 0099); a page that isn't an
// account's says nothing; a failed send is quiet.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { watchLeaving } from './leave-beacon.ts';

const stops: (() => void)[] = [];
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

function tab(signedIn: boolean, send = vi.fn(() => Promise.resolve())) {
  const page = new EventTarget();
  stops.push(watchLeaving({ signedIn: () => signedIn, page, send }));
  return { close: () => page.dispatchEvent(new Event('pagehide')), send };
}

describe('the leave beacon', () => {
  it('sends the away once each time a signed-in page closes', () => {
    const closing = tab(true);
    closing.close();
    expect(closing.send).toHaveBeenCalledTimes(1);
    closing.close();
    expect(
      closing.send,
      'a page kept in the back-forward cache closes again',
    ).toHaveBeenCalledTimes(2);
  });

  it('says nothing for a page that is not signed in to an account', () => {
    const closing = tab(false);
    closing.close();
    expect(closing.send).not.toHaveBeenCalled();
  });

  it('keeps quiet when the away fails: the window still ends it', async () => {
    const closing = tab(
      true,
      vi.fn(() => Promise.reject(new Error('offline'))),
    );
    expect(() => closing.close()).not.toThrow();
    await Promise.resolve();
    expect(closing.send).toHaveBeenCalledTimes(1);
  });

  it('stops listening when stopped', () => {
    const page = new EventTarget();
    const send = vi.fn(() => Promise.resolve());
    const stop = watchLeaving({ signedIn: () => true, page, send });
    stop();
    page.dispatchEvent(new Event('pagehide'));
    expect(send).not.toHaveBeenCalled();
  });
});
