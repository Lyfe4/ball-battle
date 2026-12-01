// A page told it is hidden or shown, in the online flows: a headless tab never reads as hidden, so
// the page's own getters are replaced (and then restored from the prototype) and it hears the
// change, as when a phone locks or another app or tab comes to the front.

/** Evaluated in the page: hidden, as a phone locking or another tab coming to the front. */
export const HIDE = `
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
  document.dispatchEvent(new Event('visibilitychange'));`;
/** Evaluated in the page: shown again (the prototype's getters). */
export const SHOW = `
  delete document.visibilityState;
  delete document.hidden;
  document.dispatchEvent(new Event('visibilitychange'));`;
