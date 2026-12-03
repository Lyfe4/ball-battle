// A slower start in tutorial games only (feedback 1, 4B; ADR 0090 addendum): the guided first
// series, and a device's first series of each way that shows a first-time "How it goes" coach (its
// first draft, first Showdown, first Blind). Offline against the bot, never live. A round starts at
// 0.75x and eases to 1x over its first 10 s of sim time. Presentation time only (ADR 0007): it scales
// how fast real time plays, never which ticks run, and depends only on the round's tick. Pure.
import { TICK_RATE } from '../sim/constants.ts';

/** The pace a tutorial round starts at. */
export const TUTORIAL_START_PACE = 0.75;

/** Ticks over which it eases to 1x: the first 10 s of sim time. */
export const TUTORIAL_RAMP_TICKS = 10 * TICK_RATE;

/** The pace at `tick` of a tutorial round: 0.75 at its start, 1 from 10 s of sim time on. */
export function tutorialPace(tick: number): number {
  if (tick >= TUTORIAL_RAMP_TICKS) return 1;
  const through = Math.max(tick, 0) / TUTORIAL_RAMP_TICKS;
  return TUTORIAL_START_PACE + (1 - TUTORIAL_START_PACE) * through;
}

/**
 * The pace a series round plays at, times the chosen speed: a tutorial series' round eases in, and
 * every other plays at today's speed, 1 from its first tick.
 */
export const seriesPace = (tutorial: boolean, tick: number): number =>
  tutorial ? tutorialPace(tick) : 1;
