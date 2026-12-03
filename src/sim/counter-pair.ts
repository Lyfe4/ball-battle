// One counter-map entry, written in a line (counter-map.ts): the data stays plain objects, the
// files that list every pair stay short, and so does the bundle.
import type { CounterEntry, Level } from './counter-map.ts';

/** Which side a pair leans to, and by how much: even, or the favoured side and its level. */
type Lean = readonly ['even'] | readonly ['x' | 'y', Level];

/** The entry for the pair x and y: `pair('frost', 'speedster', 'x', 'strong')`. */
export function pair(x: string, y: string, ...lean: Lean): CounterEntry {
  return lean[0] === 'even'
    ? { x, y, intended: lean[0] }
    : { x, y, intended: lean[0], level: lean[1] };
}
