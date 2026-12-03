// The moments the player's progress is written at (ADR 0102): a bot series decided on this page
// (its rounds count in "Your picks", bot-picks.ts), a series' result, bot or online, and "Show all
// tips again". The screens say so here; the progress sync (online code, progress-mount.ts) listens,
// so the main chunk holds none of it. A moment before that code has come waits for it.
import type { SeriesState } from '../sim/series.ts';

export interface ProgressListener {
  /** A bot series played on this page, by today's marks, was just decided. */
  decided(state: SeriesState): void;
  /** A series' result is up on this page. */
  over(): void;
  /** "Show all tips again" was pressed: the player's profile starts over too. */
  reset(): void;
}

/** Moments before anyone listened: at most a few (a page whose online code never came). */
const MOST_WAITING = 10;

let listener: ProgressListener | undefined;
let waiting: ((to: ProgressListener) => void)[] = [];

function tell(moment: (to: ProgressListener) => void): void {
  if (listener === undefined) waiting = [...waiting, moment].slice(-MOST_WAITING);
  else moment(listener);
}

/** A bot series was decided here (series.ts). */
export function seriesDecided(state: SeriesState): void {
  tell((to) => {
    to.decided(state);
  });
}

/** A series' result is up (series-panel.ts): the sync writes after `/me` anyway, so none waits. */
export function seriesOver(): void {
  listener?.over();
}

/** "Show all tips again" (settings-menu.ts), after the device's own tips are reset. */
export function tipsReset(): void {
  tell((to) => {
    to.reset();
  });
}

/** The one listener: the progress sync. Moments before it came are passed on at once, in order. */
export function onProgress(next: ProgressListener): void {
  listener = next;
  for (const moment of waiting) moment(next);
  waiting = [];
}
