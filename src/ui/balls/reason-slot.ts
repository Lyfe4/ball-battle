// A counter-map reason's place on a screen (ADR 0098): the reason, or while its chunk is on its way
// (reasons.ts) a placeholder line in the skeleton's look, busy to a screen reader. The screen draws
// again when the reasons come (`onReasons`), and the line takes the placeholder's place.
import { setText } from '../dom.ts';

/** Shows `reason` (after `lead`, "What to watch: ") in `node`, or the placeholder when undefined. */
export function showReason(node: HTMLElement, reason: string | undefined, lead = ''): void {
  const pending = reason === undefined;
  node.classList.toggle('reason-pending', pending);
  node.classList.toggle('skeleton-block', pending);
  if (pending) node.setAttribute('aria-busy', 'true');
  else node.removeAttribute('aria-busy');
  setText(node, pending ? '' : `${lead}${reason}`);
}
