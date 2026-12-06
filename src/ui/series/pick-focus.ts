// The ball that matters for each of the player's options at a round's pick (ADR 0106): answering,
// the ball they show; showing first or opening a Showdown (nothing shown), their best answer to it,
// the ball of theirs it fares worst against (the first in their order on a tie). Read from the
// counter map's levels, as every mark is; it says nothing of what they will play.
import { standingOf } from '../../sim/counter-map.ts';
import type { PickChoice } from './series-view.ts';

/** The ball of theirs `ball` is marked against at `choice`; none when they have none. */
export function mattersOf(choice: PickChoice, ball: string): string | undefined {
  if (choice.kind === 'answer' && choice.facing !== undefined) return choice.facing;
  let worst: string | undefined;
  for (const face of choice.opponents) {
    if (worst === undefined || standingOf(ball, face) < standingOf(ball, worst)) worst = face;
  }
  return worst;
}
