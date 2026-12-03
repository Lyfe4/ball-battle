// The moments the player's progress is written at (ADR 0102): a bot series decided on this page
// (its rounds count in "Your picks", bot-picks.ts) and a series' result, bot or online. The series
// screens say so here; the progress sync (online code, progress-mount.ts) listens, so the main
// chunk holds none of it. A series decided before that code has come waits for it.
import type { SeriesState } from '../sim/series.ts';

export interface ProgressListener {
  /** A bot series played on this page, by today's marks, was just decided. */
  decided(state: SeriesState): void;
  /** A series' result is up on this page. */
  over(): void;
}

/** Decided before anyone listened: at most a few (a page whose online code never came). */
const MOST_WAITING = 10;

let listener: ProgressListener | undefined;
let waiting: SeriesState[] = [];

/** A bot series was decided here (series.ts). */
export function seriesDecided(state: SeriesState): void {
  if (listener === undefined) waiting = [...waiting, state].slice(-MOST_WAITING);
  else listener.decided(state);
}

/** A series' result is up (series-panel.ts). */
export function seriesOver(): void {
  listener?.over();
}

/** The one listener: the progress sync. Series decided before it came are passed on at once. */
export function onProgress(next: ProgressListener): void {
  listener = next;
  for (const state of waiting) next.decided(state);
  waiting = [];
}
