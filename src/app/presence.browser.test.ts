// The away request in every engine (ADR 0099 addendum of 2026-12-02): a same-origin POST that each
// engine keeps alive past the page and sends in CORS mode, so it carries its Origin even under the
// site's `Referrer-Policy: no-referrer` and passes the server's CSRF check. A `sendBeacon` is a
// no-cors request, which that policy sends with `Origin: null`: refused, which is why it isn't one.
import { describe, expect, it } from 'vitest';
import { awayRequest } from './presence.ts';

describe('the away request', () => {
  it('is a kept-alive, credentialed, CORS-mode POST in this engine', () => {
    for (const why of ['left', 'hidden'] as const) {
      const { url, init } = awayRequest(why);
      const request = new Request(url, init);
      expect(request.method).toBe('POST');
      expect(request.mode).toBe('cors');
      expect(request.credentials).toBe('same-origin');
      expect(request.keepalive).toBe(true);
      expect(new URL(request.url).origin).toBe(window.location.origin);
    }
  });
});
