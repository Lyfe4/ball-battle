// A placeholder in its place from the first frame but unseen at first (ADR 0087 addendum of
// 2026-11-27): a quick answer shows no skeleton, a slow one shows it without anything moving. Its
// own module so home's Play row (main chunk) carries nothing of the Friends tab's loading states.

/** Under this from the screen showing, an answer shows no skeleton at all (ADR 0087 rule 4). */
export const SKELETON_AFTER_MS = 150;

/**
 * Keeps `node`'s place from the first frame but unseen until SKELETON_AFTER_MS has passed, so a
 * quick answer shows no skeleton and a slow one shows it without anything moving (ADR 0087 addendum
 * of 2026-11-27: `hidden` took the space away, so the skeleton pushed the page when it appeared).
 */
export function unseenAtFirst(node: HTMLElement): void {
  node.dataset['unseen'] = '';
  window.setTimeout(() => {
    delete node.dataset['unseen'];
  }, SKELETON_AFTER_MS);
  // (What replaces the placeholders in the same node clears the mark itself, so it shows at once.)
}
