// The words of the chosen ball's line (ball-line.ts): kept apart so they are tested without a page.
import type { BallDefinition } from '../../sim/types.ts';

/** Before any ball is chosen, the line says how to get one. */
export const BALL_LINE_EMPTY = 'Tap a ball to see what it does.';

/** Balls named without "the", as every other line names them (Ra's charge, Poseidon's wave). */
const NO_ARTICLE: ReadonlySet<string> = new Set(['ra', 'poseidon']);

/** The link to a ball's manual page: "About the Storm" (the text link adds its chevron). */
export function aboutLabel(ball: Pick<BallDefinition, 'id' | 'name'>): string {
  return NO_ARTICLE.has(ball.id) ? `About ${ball.name}` : `About the ${ball.name}`;
}
