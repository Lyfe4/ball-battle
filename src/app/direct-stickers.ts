// "Direct!" over a head-on bump (ADR 0100) is built but off: `?direct` in the page's address turns
// it on for that page load, so it can be compared with and without on staging before it is chosen.
// Read once, when the arena is made.

/** True when the address asks for "Direct!" stickers. */
export function directStickers(search: string): boolean {
  return new URLSearchParams(search).has('direct');
}
