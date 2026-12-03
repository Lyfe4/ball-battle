// The device's facts (progress-facts.ts) as one set across its holders, for the progress sync
// (ADR 0102): online code, so the main chunk carries none of it (ADR 0094). Pure.
import type { FactHolder } from './progress-facts.ts';

/** Facts sorted and without repeats: the one form a set of them is sent and compared in. */
export const normalFacts = (facts: Iterable<string>): string[] => [...new Set(facts)].sort();

/** The facts of `mine` that `known` lacks: what a device still has to send. */
export function factsMissing(mine: Iterable<string>, known: Iterable<string>): string[] {
  const have = new Set(known);
  return normalFacts([...mine].filter((fact) => !have.has(fact)));
}

/** Every fact this device holds. */
export const deviceFacts = (holders: readonly FactHolder[]): string[] =>
  normalFacts(holders.flatMap((holder) => holder.facts()));

/** Every holder learns `facts`. */
export function absorbFacts(holders: readonly FactHolder[], facts: readonly string[]): void {
  for (const holder of holders) holder.absorb(facts);
}

/** Every holder drops its facts, then learns `facts`: the account's set replaces the device's. */
export function adoptFacts(holders: readonly FactHolder[], facts: readonly string[]): void {
  for (const holder of holders) holder.forget();
  absorbFacts(holders, facts);
}
