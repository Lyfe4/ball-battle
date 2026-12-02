// What home's Play carries on with (ADR 0046; feedback 1, 3A): an undecided series held by a Back
// or a reload, else a draft against the bot left under way. A series comes first: it is further
// on, and New series forgets both. Pure.
import type { SeriesState } from '../sim/series.ts';
import type { DraftSession } from './draft-session.ts';

export type HeldPlay =
  | { readonly kind: 'series'; readonly state: SeriesState }
  | { readonly kind: 'draft'; readonly session: DraftSession };

export function heldPlayOf(
  series: SeriesState | undefined,
  draft: DraftSession | undefined,
): HeldPlay | undefined {
  if (series !== undefined) return { kind: 'series', state: series };
  return draft === undefined ? undefined : { kind: 'draft', session: draft };
}
