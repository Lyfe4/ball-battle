// A round's pick in a flow (ADR 0106 and its addendum of 2026-12-07): answering their shown ball,
// a row picks on one tap; with nothing of theirs shown (showing first, Showdown's opener), a row of
// the table chooses and the table's one action plays it.

/** What picks a ball, a row's own button or a table's row, as a selector part. */
export const PICK = ':is(.pick-row-pick, .pick-table-row)';

/** A ball's row at a round's pick, either kind. */
export const PICK_ROW = ':is(.pick-row, .pick-table-row)';

/** Picks `target`'s ball: a row's button, or a table's row and then its action (none: nothing). */
export function pickBall(target: HTMLElement | undefined): void {
  if (target === undefined) return;
  target.click();
  if (!target.matches('.pick-table-row')) return;
  target.closest('.pick-table')?.querySelector<HTMLElement>('.pick-table-go')?.click();
}

/** As `pickBall`, through a flow's own `click` (a real pointer, or a tap). */
export async function pickWith(
  click: (target: HTMLElement) => Promise<unknown>,
  target: HTMLElement,
): Promise<void> {
  await click(target);
  if (!target.matches('.pick-table-row')) return;
  const go = target.closest('.pick-table')?.querySelector<HTMLElement>('.pick-table-go');
  if (go !== undefined && go !== null) await click(go);
}
