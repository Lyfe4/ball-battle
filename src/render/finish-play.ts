// The arena's side of a knockout's finish (finish.ts): the knockout tick held through its lead, and
// the finished match drawn on its running-on tick. Plain state for the frame loop; presentation only.
import type { PresentationClock } from '../app/presentation-clock.ts';
import type { StepResult, WorldState } from '../sim/types.ts';
import { finishedWorld, finishOf, finishRunning, type Finish } from './finish.ts';

/** A tick whose effects wait for its lead: applied at `atMs`, once the lead has played. */
export interface HeldTick {
  readonly previous: WorldState;
  readonly result: StepResult;
  readonly atMs: number;
}

export interface FinishPlay {
  /**
   * A tick just played at effect time `nowMs`, its lead `leadMs`: true when its effects (and the
   * knockout's sound) wait for the lead, held here until `due`.
   */
  played(previous: WorldState, result: StepResult, nowMs: number, leadMs: number): boolean;
  /** The held tick once the clock's lead has run out (taken: it is returned once). */
  due(clock: PresentationClock): HeldTick | undefined;
  /** The world to draw at effect time `nowMs`. */
  drawn(world: WorldState, nowMs: number): WorldState;
  /** Whether the court still changes at `nowMs` because of a finish. */
  running(nowMs: number): boolean;
  reset(): void;
}

export function createFinishPlay(): FinishPlay {
  let finish: Finish | undefined;
  let held: HeldTick | undefined;
  return {
    played(previous, result, nowMs, leadMs) {
      const ended = finishOf(previous, result, nowMs, leadMs);
      if (ended !== undefined) finish = ended;
      if (leadMs <= 0) return false;
      held = { previous, result, atMs: nowMs + leadMs };
      return true;
    },
    due(clock) {
      // The lead runs out in the clock (presentation-clock.ts), never by comparing sums of floats.
      if (held === undefined || (clock.leadMs ?? 0) > 0) return undefined;
      const tick = held;
      held = undefined;
      return tick;
    },
    drawn(world, nowMs) {
      return finish === undefined ? world : finishedWorld(world, finish, nowMs);
    },
    running(nowMs) {
      return finish !== undefined && finishRunning(finish, nowMs);
    },
    reset() {
      finish = undefined;
      held = undefined;
    },
  };
}
