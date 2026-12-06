// What the player has seen, as facts (ADR 0102): short strings such as `hint:archer`, one flat set,
// so two copies of it merge by a plain union and every fact is either there or not. The device's
// own keys stay the working copy (tips.ts, first-series.ts read and write them as before): each
// takes the kinds it owns from a set and leaves the rest (a newer page's kinds) alone. The server
// keeps only facts of this grammar (`FACT`, src/api/progress.ts); the sets are merged in
// holder-facts.ts, online code. Pure.
//
//   first:graduated   the guided first series was played to its end (or left)
//   first:done        it was skipped, or the device had played before it existed
//   hint:<id>         that ball's ability tip has shown (`hint:headOn`, ADR 0100)
//   ready:<a>|<b>     that pairing's What to watch card has shown (ids sorted)
//   chose:<way>       that way's "New" tag is gone
//   coach:<way>       that way's first-time "How it goes" coach has shown
//   line:favoured     "Favoured is never certain" had been said (a line taken out on 2026-12-07:
//                     an account may still hold it; nothing reads it)

/** What the facts of one kind name: `valuesOf(['hint:archer'], 'hint')` is `['archer']`. */
export const valuesOf = (facts: readonly string[], kind: string): string[] =>
  facts.filter((fact) => fact.startsWith(`${kind}:`)).map((fact) => fact.slice(kind.length + 1));

/** Something that holds part of the facts on this device: the tips and the first series. */
export interface FactHolder {
  /** The facts it holds now (this page's memory, which outlives storage that throws). */
  facts(): readonly string[];
  /** Learns the facts of its kinds in `facts` (a union: nothing it holds is taken away). */
  absorb(facts: readonly string[]): void;
  /**
   * Drops every fact it holds: "Show all tips again" was pressed for the player on another device
   * (a newer generation, ADR 0102). The device's own switches stay.
   */
  forget(): void;
}
