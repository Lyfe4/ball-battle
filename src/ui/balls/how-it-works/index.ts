// Each ball's "How it works" (ADR 0049), by id: read only by the manual, so it lives with the
// manual's chunk rather than in the ball definitions the first script carries (ADR 0105
// addendum).
import { HOW_IT_WORKS_FIRST } from './first.ts';
import { HOW_IT_WORKS_SECOND } from './second.ts';
import { HOW_IT_WORKS_THIRD } from './third.ts';

const HOW_IT_WORKS: Readonly<Record<string, readonly string[]>> = {
  ...HOW_IT_WORKS_FIRST,
  ...HOW_IT_WORKS_SECOND,
  ...HOW_IT_WORKS_THIRD,
};

/** A ball's How it works lines, in order; none for an id with none. */
export function howItWorksOf(id: string): readonly string[] {
  return HOW_IT_WORKS[id] ?? [];
}
