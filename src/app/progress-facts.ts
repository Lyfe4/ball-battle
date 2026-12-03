// What the player has seen, as facts (ADR 0102): short strings such as `hint:archer`, one flat set,
// so two copies of it merge by a plain union and every fact is either there or not. The device's
// own keys stay the working copy (tips.ts, first-series.ts read and write them as before); this
// module is only the grammar both sides of the sync agree on, and the sums over it. Pure.
//
//   first:graduated   the guided first series was played to its end (or left)
//   first:done        it was skipped, or the device had played before it existed
//   hint:<id>         that ball's ability tip has shown (`hint:headOn`, ADR 0100)
//   ready:<a>|<b>     that pairing's What to watch card has shown (ids sorted)
//   chose:<way>       that way's "New" tag is gone
//   coach:<way>       that way's first-time "How it goes" coach has shown
//   line:favoured     "Favoured is never certain" has been said
import type { Way } from './first-series.ts';

/** The first series' ladder: a device takes the highest it knows (guided is no fact at all). */
export type FirstFact = 'graduated' | 'done';

/** Facts split by what owns them on the device. */
export interface FactParts {
  readonly first?: FirstFact;
  readonly hints: readonly string[];
  readonly ready: readonly string[];
  readonly chose: readonly Way[];
  readonly coach: readonly Way[];
  readonly favouredLoss: boolean;
}

/** The ways a `chose:` or `coach:` fact may name. */
const WAYS: readonly Way[] = ['reveal', 'showdown', 'blind', 'draft'];
const isWay = (text: string): text is Way => (WAYS as readonly string[]).includes(text);

/** An id as the server checks it: the shape only, never the roster (ADR 0052). */
const ID = /^[A-Za-z0-9-]{1,32}$/;
const PAIR = /^[a-z0-9-]{1,32}\|[a-z0-9-]{1,32}$/;

/** The highest of two rungs of the first series' ladder (guided < graduated < done). */
export function higherFirst(
  a: FirstFact | undefined,
  b: FirstFact | undefined,
): FirstFact | undefined {
  if (a === 'done' || b === 'done') return 'done';
  return a ?? b;
}

/** Facts sorted and without repeats: the one form a set of them is sent and compared in. */
export const normalFacts = (facts: Iterable<string>): string[] => [...new Set(facts)].sort();

/** Every fact in either set. Order-free, and adding a set twice changes nothing. */
export const unionFacts = (a: Iterable<string>, b: Iterable<string>): string[] =>
  normalFacts([...a, ...b]);

/** The facts of `mine` that `known` lacks: what a device still has to send. */
export function factsMissing(mine: Iterable<string>, known: Iterable<string>): string[] {
  const have = new Set(known);
  return normalFacts([...mine].filter((fact) => !have.has(fact)));
}

/** The facts of the parts (the inverse of `partsOf` for every well-formed fact). */
export function factsOfParts(parts: FactParts): string[] {
  return normalFacts([
    ...(parts.first === undefined ? [] : [`first:${parts.first}`]),
    ...parts.hints.map((id) => `hint:${id}`),
    ...parts.ready.map((pair) => `ready:${pair}`),
    ...parts.chose.map((way) => `chose:${way}`),
    ...parts.coach.map((way) => `coach:${way}`),
    ...(parts.favouredLoss ? ['line:favoured'] : []),
  ]);
}

/** Facts split by owner. Anything off the grammar (a newer page's kind of fact) is left out. */
export function partsOf(facts: Iterable<string>): FactParts {
  let first: FirstFact | undefined;
  const hints: string[] = [];
  const ready: string[] = [];
  const chose: Way[] = [];
  const coach: Way[] = [];
  let favouredLoss = false;
  for (const fact of facts) {
    const colon = fact.indexOf(':');
    const kind = fact.slice(0, colon);
    const value = fact.slice(colon + 1);
    if (colon < 0) continue;
    if (kind === 'first' && (value === 'graduated' || value === 'done')) {
      first = higherFirst(first, value);
    } else if (kind === 'hint' && ID.test(value)) hints.push(value);
    else if (kind === 'ready' && PAIR.test(value)) ready.push(value);
    else if (kind === 'chose' && isWay(value)) chose.push(value);
    else if (kind === 'coach' && isWay(value)) coach.push(value);
    else if (fact === 'line:favoured') favouredLoss = true;
  }
  return {
    ...(first === undefined ? {} : { first }),
    hints: normalFacts(hints),
    ready: normalFacts(ready),
    chose: normalFacts(chose) as Way[],
    coach: normalFacts(coach) as Way[],
    favouredLoss,
  };
}

/** Something that holds part of the facts on this device: the tips and the first series. */
export interface FactHolder {
  /** The facts it holds now (this page's memory, which outlives storage that throws). */
  facts(): readonly string[];
  /** Learns `parts` (a union: nothing it holds is taken away). */
  absorb(parts: FactParts): void;
}

/** Every fact this device holds. */
export const deviceFacts = (holders: readonly FactHolder[]): string[] =>
  normalFacts(holders.flatMap((holder) => holder.facts()));

/** Every holder learns `facts`. */
export function absorbFacts(holders: readonly FactHolder[], facts: Iterable<string>): void {
  const parts = partsOf(facts);
  for (const holder of holders) holder.absorb(parts);
}
