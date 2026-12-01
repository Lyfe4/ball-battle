// When a series screen asks again (ADR 0085, 0099): by turns, waiting on the other side, every
// 15 s without pokes; with them, only the safety read or just after the turn's deadline, which
// nobody pokes; never while it is the viewer's own turn, and never once the series is over.
import { describe, expect, it } from 'vitest';
import type { SeriesView } from '../api/series.ts';
import { DEADLINE_MARGIN_MS } from '../app/poke-pace.ts';
import { nextAskOf, TURNS_POLL_MS, TURNS_SAFETY_MS } from './series-ask.ts';

const NOW = Date.parse('2026-12-01T10:00:00Z');
const inMs = (ms: number) => new Date(NOW + ms).toISOString();

/** Only what the pacing reads of a view. */
const view = (part: Partial<SeriesView>): SeriesView =>
  ({ status: 'open', you: 'a', turn: 'b', deadline: inMs(3_600_000), ...part }) as SeriesView;
const neverLive = () => {
  throw new Error('Not live');
};

describe('asking again about a series by turns', () => {
  it('asks every 15 s while waiting without pokes', () => {
    expect(nextAskOf(view({}), false, neverLive, false, NOW)).toBe(TURNS_POLL_MS);
  });

  it('with pokes, waits for them: only the safety read', () => {
    expect(nextAskOf(view({}), false, neverLive, true, NOW)).toBe(TURNS_SAFETY_MS);
  });

  it('with pokes, reads just after a deadline that comes before the safety read', () => {
    expect(nextAskOf(view({ deadline: inMs(30_000) }), false, neverLive, true, NOW)).toBe(
      30_000 + DEADLINE_MARGIN_MS,
    );
    expect(nextAskOf(view({ deadline: inMs(-1_000) }), false, neverLive, true, NOW)).toBe(
      TURNS_POLL_MS,
    );
  });

  it('asks nothing on the viewer’s own turn or once the series is over', () => {
    expect(nextAskOf(view({ turn: 'a' }), false, neverLive, true, NOW)).toBeUndefined();
    expect(nextAskOf(view({ turn: 'both' }), false, neverLive, false, NOW)).toBeUndefined();
    expect(nextAskOf(view({ status: 'finished' }), false, neverLive, false, NOW)).toBeUndefined();
  });

  it('leaves a live series to its driver', () => {
    expect(nextAskOf(view({}), true, () => 2_000, true, NOW)).toBe(2_000);
  });
});
