// A ruleset's counter-map sides as data (ADR 0102): `rulesets/r<N>/marks.json`, the favoured ball
// of every pairing that isn't even, keyed by the two ids sorted and joined by `|`. The server counts
// a player's online picks by the marks of each series' own ruleset (src/server/picks.ts) and imports
// no sim, so `pnpm ruleset:freeze` writes the file beside the bundle. Rulesets 15 to 26 were written
// from the counter map at each one's freeze commit.
export interface MarksFile {
  readonly ruleset: number;
  readonly favoured: Readonly<Record<string, string>>;
}

/** The marks of `roster` by `matchup` (src/sim/counter-map.ts `matchupOf`), as the file holds them. */
export function marksFile(
  ruleset: number,
  roster: readonly string[],
  matchup: (a: string, b: string) => { readonly favoured: string } | undefined,
): MarksFile {
  const favoured: [string, string][] = [];
  for (const a of roster) {
    for (const b of roster) {
      if (a >= b) continue;
      const found = matchup(a, b);
      if (found !== undefined) favoured.push([`${a}|${b}`, found.favoured]);
    }
  }
  favoured.sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0));
  return { ruleset, favoured: Object.fromEntries(favoured) };
}

/** The file's text: stable, readable, one pairing a line. */
export const marksText = (marks: MarksFile): string => `${JSON.stringify(marks, null, 2)}\n`;
