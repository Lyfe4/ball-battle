// A poke hub for unit tests (ADR 0082): wanted and listened to like the page's, with pokes and
// up/down sent by the test.
import type { PokeEvent } from '../api/poke.ts';
import type { PokeHub, PokeListener } from './poke-hub.ts';

export function fakeHub() {
  const listeners = new Set<PokeListener>();
  let wants = 0;
  const hub: PokeHub & { up: boolean } = {
    up: false,
    want() {
      wants += 1;
      return () => {
        wants -= 1;
      };
    },
    listen(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    refresh: () => undefined,
  };
  return {
    hub,
    wants: () => wants,
    poke: (event: PokeEvent) => {
      for (const listener of listeners) listener.onPoke?.(event);
    },
    state(up: boolean) {
      hub.up = up;
      for (const listener of listeners) listener.onState?.(up);
    },
  };
}
