# 0098: The counter map's reasons are the UI's, a chunk of their own

- Status: Accepted (2026-11-30, Calvin approved the split the night before)
- Date: 2026-11-30
- Builds on: ADR 0010 (counters from mechanics, each with a reason), ADR 0019 (the bot reads the
  map), ADR 0024 (ball and matchup text read from the definitions and the map), ADR 0052 (the
  sim's public API and its frozen bundles), ADR 0073 (the levels)

## Context

Every pair of balls has a counter-map entry: which side is favoured, by how much, and a one-line
reason ("The Bloom bumps seldom, so Ra charges; a 38 flare is most of the Bloom's 52."). With 35
balls that is 595 reasons, about 45 kB of text, and it sat in the first script because the map is
sim data: the bots read the levels, so `src/sim/counter-map*.ts` is imported by the game from the
start. The reasons were the largest block left in that script after sound became a chunk
(2026-11-29). Only screens read them: a matchup's tooltip, the manual's ball pages and its chart,
the quick match's verdict and the ready card's "What to watch". The sim, the bots and the server
never do.

## Decision

1. **The map keeps the levels, the UI keeps the words.** `src/sim/counter-map-<ball>.ts` holds
   each pair's sides and level as before, with no `reason`. The reason for each pair is in
   `src/ui/balls/reasons/reasons-<ball>.ts`, one line a pair, keyed `"x|y"` exactly as the map's
   entry names the pair, and `reasons/index.ts` gathers them (`COUNTER_REASONS`).
2. **A chunk, asked for when first needed.** `src/ui/balls/reasons.ts` loads it with `import()`
   the first time a reason is asked for (`reasonOf`, `loadReasons`), never in the first script.
   Until it has come, `reasonOf` is `undefined` and the reason's place shows a placeholder line in
   the skeleton's look, busy to a screen reader (`reason-slot.ts`); the screen fills it when the
   chunk comes (`onReasons`). A tooltip gains its reason line on the screen's next draw. The ready
   card fills its "What to watch" only if it still shows the same pair. A failed load is asked for
   again the next time a reason is needed.
3. **No ruleset bump.** Reasons are text (ADR 0022: text-only changes need none); the levels and
   sides are untouched, so every fingerprint and known result is unchanged. Frozen bundles keep
   whatever they froze.
4. **The budget follows.** The online build's first script went from 139.7 to 129.2 kB gzipped,
   and its scripts' total rose from 193.4 to 195.8 kB (the reasons gzip less well on their own,
   12.7 kB, plus the chunk's wrapping). Measured with the draft's hints and the knockout's finish
   that landed beside it: the first script 131.4 kB, the scripts 198.2 kB. The budgets sit about
   3 kB over that, as before: the first script's down from 143 to 134 kB, the scripts' total up
   from 197 to 201 kB (`scripts/bundle-budget.ts`).

## How a new ball's reasons are written from now on

- Add its map entries (sides and level, one per existing ball) to its `src/sim/counter-map-*.ts`
  file as before, with the measured levels (ADR 0073).
- Add **one reason per entry** to `src/ui/balls/reasons/reasons-<same name>.ts`, keyed `"x|y"` in
  the same order as the entry (`{ x: 'ra', y: 'bloom' }` is `'ra|bloom'`), and spread its record in
  `reasons/index.ts`. A new file for a new ball mirrors its counter-map file's name.
- The rules for the words are unchanged (`docs/what-to-watch.md`): name both balls, say what to
  watch rather than who wins (the mark says that), no certainty words, at most 90 characters.
- `scripts/counter-map.test.ts` fails until the reasons cover exactly the map's pairs (none
  missing, none left over) and each passes the word rules; `matchups.test.ts` keeps certainty out
  of every reason.

## Consequences

- A ball's matchup story is in two files instead of one. The key test names any pair that is in
  one but not the other, so they cannot drift apart silently.
- A screen that shows a reason before the chunk has come (a cold link to a manual page on a slow
  network) shows a one-line placeholder for a moment. A two-line reason then takes one line more
  than its placeholder: the placeholder is sized for the common one-line case.
- The server and the frozen bundles carry no reasons any more from the next freeze on, which also
  makes the next ruleset's `sim.mjs` smaller.
