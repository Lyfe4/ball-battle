// Slows one module on the browser projects' dev server, for a flow that must see the page wait for
// a chunk (first-paint-flow.ts: the Balls manual's, ADR 0094): a request for the path the
// SLOW_CHUNK_COOKIE names waits the milliseconds it gives. A cookie, because the test's frame sends
// it with every same-origin module request in every engine, where a flow can set no header.
import type { Plugin } from 'vite';

/** `<path>:<ms>`, its path URI-encoded: e.g. `%2Fsrc%2Fscreens%2Fmanual.ts:600`. */
export const SLOW_CHUNK_COOKIE = 'bb-slow-chunk';

/** The path and delay a request's cookie header asks for, if any. */
export function slowChunkOf(cookie: string | undefined): { path: string; ms: number } | undefined {
  const value = cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SLOW_CHUNK_COOKIE}=`))
    ?.slice(SLOW_CHUNK_COOKIE.length + 1);
  const at = value?.lastIndexOf(':') ?? -1;
  if (value === undefined || at < 0) return undefined;
  const ms = Number(value.slice(at + 1));
  if (!Number.isFinite(ms) || ms <= 0) return undefined;
  return { path: decodeURIComponent(value.slice(0, at)), ms };
}

export const slowChunks: Plugin = {
  name: 'ballbattle-slow-chunk',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use((request, _response, next) => {
      const slow = slowChunkOf(request.headers.cookie);
      const path = request.url?.split('?')[0];
      if (slow === undefined || path !== slow.path) {
        next();
        return;
      }
      setTimeout(next, slow.ms);
    });
  },
};
