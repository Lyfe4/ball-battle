// The ticks a frame played, put on screen and heard (arena.ts): each tick's effects at the frame's
// effect time, and a knockout dealt by a sweeping ring held through its lead (finish.ts) so the ring
// reaches the ball before the knockout's moment and sound. Presentation only (ADR 0007).
import type { PlayedTick, Playback, TickFeel } from './app/playback.ts';
import type { Effects } from './render/effects.ts';
import { isKnockoutPart, leadMsOf } from './render/finish.ts';
import { createFinishPlay, type FinishPlay } from './render/finish-play.ts';
import { feelOf, wallBounces } from './render/impact.ts';
import type { Moments } from './render/moments.ts';
import type { Rewinds } from './render/rewind.ts';
import type { SourceChips } from './render/source-chips.ts';
import type { SimEvent, StepResult, WorldState } from './sim/types.ts';
import type { ArenaTips } from './ui/arena-tips.ts';

/** Everything a tick's events drive on screen. */
export interface TickParts {
  readonly effects: Effects;
  readonly rewinds: Rewinds;
  readonly moments: Moments;
  readonly sourceChips: SourceChips;
  readonly tips: ArenaTips;
}

export interface ArenaTicks {
  readonly finishes: FinishPlay;
  /** What a tick asks of the clock: its hit-stop and slow-mo, and a finishing ring's lead. */
  feel(result: StepResult, reducedMotion: boolean): TickFeel;
  /** Shows and hears the ticks a frame played; `hear` sounds a tick's events (or not). */
  played(
    ticks: readonly PlayedTick[],
    playback: Playback,
    reducedMotion: boolean,
    hear: (events: readonly SimEvent[], previous: WorldState, result: StepResult) => void,
  ): void;
}

export function createArenaTicks(parts: TickParts): ArenaTicks {
  const finishes = createFinishPlay();

  /** A tick's effects, at effect time `atMs`. */
  function apply(previous: WorldState, result: StepResult, atMs: number): void {
    parts.effects.apply(result.events, atMs, previous);
    parts.rewinds.apply(result.events, atMs);
    parts.moments.apply(result.events, previous, result.world, atMs);
    parts.sourceChips.apply(result.events, atMs);
    parts.tips.apply(result.events, result.world, atMs);
    parts.effects.bounced(wallBounces(previous, result.world), atMs);
  }

  return {
    finishes,
    feel: (result, reduced) => ({
      ...feelOf(result.events, reduced),
      leadMs: leadMsOf(result, reduced),
    }),
    played(ticks, playback, reduced, hear) {
      for (const { previous, result } of ticks) {
        // A knockout dealt by a sweeping ring waits for the ring: the ring's own sound now, the
        // knockout's with its moment.
        if (finishes.played(previous, result, playback.effectMs, leadMsOf(result, reduced))) {
          hear(
            result.events.filter((event) => !isKnockoutPart(event)),
            previous,
            result,
          );
          continue;
        }
        hear(result.events, previous, result);
        apply(previous, result, playback.effectMs);
      }
      const due = finishes.due(playback.clock);
      if (due !== undefined) {
        hear(due.result.events.filter(isKnockoutPart), due.previous, due.result);
        apply(due.previous, due.result, due.atMs);
      }
    },
  };
}
