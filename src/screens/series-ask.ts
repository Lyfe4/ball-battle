// When a series screen asks about its series again (ADR 0053, 0085, 0099), apart from the DOM so
// it is tested on its own.
import type { SeriesView } from '../api/series.ts';
import { dueOf } from '../app/online-series.ts';
import { DEADLINE_MARGIN_MS } from '../app/poke-pace.ts';

/**
 * How often a page waiting on the other side of a series by turns asks whether it moved, with no
 * poke socket; with one, the other's turn arrives by poke (ADR 0085) and this is only a safety read
 * for a lost poke, or just after the turn's deadline, which nobody pokes (ADR 0099).
 */
export const TURNS_POLL_MS = 15_000;
export const TURNS_SAFETY_MS = 120_000;

/**
 * When to ask about a series again, in ms: live, `liveEvery(view)` while open (the live driver's
 * `askEvery`); by turns, while waiting on the other side, TURNS_POLL_MS without pokes, and with
 * them (`poked`) the safety read or just after the turn's deadline, whichever is first.
 */
export function nextAskOf(
  view: SeriesView,
  live: boolean,
  liveEvery: (view: SeriesView) => number,
  poked = false,
  now = Date.now(),
): number | undefined {
  if (view.status !== 'open') return undefined;
  if (live) return liveEvery(view);
  if (dueOf(view).includes(view.you)) return undefined;
  if (!poked) return TURNS_POLL_MS;
  const until = view.deadline === null ? Number.NaN : Date.parse(view.deadline) - now;
  if (Number.isNaN(until)) return TURNS_SAFETY_MS;
  return until < 0 ? TURNS_POLL_MS : Math.min(TURNS_SAFETY_MS, until + DEADLINE_MARGIN_MS);
}
