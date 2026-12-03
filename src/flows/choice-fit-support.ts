// Whether every choice in a group of segmented buttons shows whole (What to play, ADR 0081): its
// name is never clipped, keeps its padding, and the chosen check (choice.css: a disc on the top
// right corner, a third of it outside, ringed in the page colour) sits clear of the name. Measured
// on the name's own text (a Range), not its block, which is as wide as the button.
const BADGE_RING_PX = 2;

const px = (value: string) => Number.parseFloat(value) || 0;

/** The problems in `root`'s visible segmented buttons, as "Showdown: clipped" lines; none is []. */
export function choiceFitProblems(root: ParentNode): string[] {
  const problems: string[] = [];
  for (const button of root.querySelectorAll<HTMLElement>('.segmented-button')) {
    if (button.closest('[hidden]') !== null) continue;
    const text = button.querySelector<HTMLElement>('.segmented-text');
    if (text === null) continue;
    const name = text.firstChild?.textContent ?? '';
    if (text.scrollWidth > text.clientWidth) problems.push(`${name}: clipped`);
    const range = document.createRange();
    range.selectNodeContents(text);
    const ink = range.getBoundingClientRect();
    const box = button.getBoundingClientRect();
    const style = getComputedStyle(button);
    const inside = {
      left: box.left + px(style.borderLeftWidth) + px(style.paddingLeft),
      right: box.right - px(style.borderRightWidth) - px(style.paddingRight),
    };
    if (ink.left < inside.left - 0.5 || ink.right > inside.right + 0.5) {
      problems.push(`${name}: past its padding`);
    }
    if (button.getAttribute('aria-pressed') !== 'true') continue;
    const badge = getComputedStyle(button, '::before');
    const size = px(badge.width);
    const radius = size / 2 + BADGE_RING_PX;
    const centre = {
      x: box.right - px(badge.right) - size / 2,
      y: box.top + px(badge.top) + size / 2,
    };
    const nearest = {
      x: Math.min(Math.max(centre.x, ink.left), ink.right),
      y: Math.min(Math.max(centre.y, ink.top), ink.bottom),
    };
    if (Math.hypot(nearest.x - centre.x, nearest.y - centre.y) < radius) {
      problems.push(`${name}: under its check`);
    }
  }
  return problems;
}

/** The top of each visible group's first button, by the group's label, in each column. */
export function groupTops(root: ParentNode): Record<string, number> {
  const tops: Record<string, number> = {};
  for (const group of root.querySelectorAll<HTMLElement>('.play-sheet-group')) {
    if (group.closest('[hidden]') !== null) continue;
    const label = group.querySelector('.segmented-label')?.textContent ?? '';
    const first = group.querySelector('.segmented-button');
    if (first !== null) tops[label] = first.getBoundingClientRect().top;
  }
  return tops;
}
