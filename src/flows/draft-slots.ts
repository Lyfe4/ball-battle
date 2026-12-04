// Every pick slot of the draft holds what it shows (2026-12-04): on a desktop a card keeps its
// full size with its circle and ball inside, before and after picks, in any draft of the page. A
// slot emptied for a new draft in the same page lost its ball's room and collapsed, its circle
// spilling out of the card and over the line under the trays.

/** Half a pixel: the boxes are laid out to fractions. */
const SLACK = 0.5;

const fixed = (px: number) => px.toFixed(1);

/** What the draft's trays in `doc` show outside their slots, each named with `where`. */
export function slotProblems(doc: Document, where: string): string[] {
  const view = doc.defaultView;
  if (view === null) return [`${where}: no window`];
  const problems: string[] = [];
  for (const tray of doc.querySelectorAll<HTMLElement>('.draft-tray')) {
    if (tray.closest('[hidden]') !== null || tray.getClientRects().length === 0) continue;
    const side = tray.dataset['side'] ?? '?';
    const trayBox = tray.getBoundingClientRect();
    tray.querySelectorAll<HTMLElement>('.draft-slot').forEach((slot, index) => {
      if (slot.hidden) return;
      const name = `${where}: ${side}'s slot ${String(index + 1)}`;
      const box = slot.getBoundingClientRect();
      if (box.bottom > trayBox.bottom + SLACK) problems.push(`${name} ends below its tray`);
      // A desktop card's empty circle is drawn by the slot itself.
      const circle = view.getComputedStyle(slot, '::before');
      if (circle.content !== 'none' && circle.position === 'absolute') {
        const bottom = box.top + parseFloat(circle.top) + parseFloat(circle.height);
        if (bottom > box.bottom + SLACK) {
          problems.push(
            `${name}: its circle spills out (${fixed(bottom - box.top)} of ${fixed(box.height)} px)`,
          );
        }
      }
      for (const part of slot.querySelectorAll<HTMLElement>('.draft-slot-icon, .draft-slot-name')) {
        const shown = part.getBoundingClientRect();
        if (shown.height === 0) continue;
        if (shown.top < box.top - SLACK || shown.bottom > box.bottom + SLACK) {
          problems.push(`${name}: its ${part.className} outside it`);
        }
      }
    });
  }
  return problems;
}
