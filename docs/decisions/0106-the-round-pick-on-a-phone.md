# 0106: The round pick on a phone: one mark against the ball that matters, Plan ahead folded

- Status: Accepted (2026-12-06)
- Date: 2026-12-06
- Builds on: ADR 0025 (show less), 0035 (pick screens that never give the bot's move away), 0037
  (marks as tap targets), 0048 (Best of 5), 0054 (the live pick clock), 0067 (beside), 0073 (the
  marks' levels), 0095 (the draft's six balls a side)

## Context

A round's pick was a type chart: every ball of the player's against every ball of theirs, a key
under it and the series track over it. With a draft's six balls a side (ADR 0095) that is a grid
of 36 marks, and at 390 x 844 a live Best of 5 pick scrolled. The decision needs four things:
their ball, the player's balls each with its mark against that ball, the clock and the action.
Two layouts were tried on a phone (`proposals-phoneux/`, git-ignored: one column against their
ball, tap to play; or choose a tile, then play). Calvin chose the first (option A), for every pick
screen, bot and live, and asked for the full chart to stay one tap away, named for looking ahead.

## Decision

1. **One row per ball, one mark** (`pick-rows.ts`). Each of the player's balls is one row: its
   drawing and name, the mark's words ("strongly favoured", "even", "unfavoured") and the mark
   (a 44 px tap that explains, ADR 0037). One tap on the row plays it, as before. The mark is
   against the ball that matters now (`pick-focus.ts`):
   - answering their shown ball: that ball (the banner names it; the mark is ringed);
   - showing first, and Showdown's opener (nothing shown, both "blind" picks): their best answer
     to it, the ball of theirs it fares worst against (the first in their order on a tie), drawn
     small beside the mark. The banner says so: "Marked vs the bot's best answer to each." It is
     read from the counter map, as every mark is, and says nothing of what they will play: the
     same mark was in the chart's row before (ADR 0035 holds).

   A Blind series has no round pick (its order is set in the lineup), so there is nothing to change.

2. **No key.** Every row says its mark in words; the legend's `?` still explains each symbol once.
3. **Plan ahead: vs all theirs** (`pick-plan.ts`), a fold under the rows. Closed it is one row of
   the system: its name, their remaining balls drawn small (overlapping a little) so it is plain
   what opens, and its own "Open ▾" / "Close ▴"; a row of the button system (`.sheet-row`). Open it is the chart as before (their balls
   heading the columns, the answered one ringed, each mark a tap that explains and never picks).
   Open or closed is remembered on the device (`plan-ahead.ts`, `ballbattle.planAhead`): a player
   who looks ahead finds it open next round. Never chosen, it starts open on a desktop and closed
   on a phone. Only the player's own tap is remembered. Hidden when they have one ball left.
4. **The track folds to its score line** while a later round's pick is asked on an upright phone,
   as round 1's step already did (ADR 0090 addendum): "Round 3 · You 1–1 Bot ▾", the track a tap
   away. Between rounds with nothing to pick (Play round) nothing changes.
5. **Live, the clock's card says "Your pick"**: the banner names what is answered only (its "Pick
   your answer." goes while the clock shows).
6. **Sideways** the rows take two columns, 44 px tall, closer together, and the banner reads on one
   line where it fits (as a desktop's already did), so six balls and Plan ahead fit 320 px. Round
   1's own step keeps its two columns: the left one only as wide as the score line with `?` and the
   gear (14.5rem), the rows two by two in the rest, each with its mark and, nothing shown, the ball
   it is against, but not the mark's words (they are the mark's, and the `?` explains it); a name
   is cut only where nothing else is left (the longest, Necromancer, at 667 x 320). While a coach
   explains that pick, the banner's second line waits, so the coach's notch reaches the rows.
   **A desktop** keeps one column in its panel and starts Plan ahead open.

Nothing moves as Plan ahead opens: it is last in the pick, so the rows above keep their places.

## Fit

At the page's top, with Plan ahead closed, the banner, every pick row and the Plan ahead row are
wholly in view without a scroll, for an answer, showing first and the opener, on a Best of 5
drafted against the bot (six balls a side): 390 x 664, 390 x 844, 812 x 375, 667 x 320 and
1920 x 1080 (`pick-fit-flow.ts`, one file per project). Live, at 390 x 664 with the clock, the same
in a Best of 5 live draft's round 1, Reveal (showing first, then the answer on the other phone) and
Showdown (both openers) (`live-draft-end.online.test.ts`, `pickOutOfView`). The fit flow was seen
failing on the chart before (667 x 320, showing first: "pick-row at 281-329 of 320", the Plan
ahead row did not exist).

## Not chosen

- **Choose, then play** (option B): a stray tap costs nothing, but every pick takes two taps under
  a 30 s clock.
- **Keeping the chart for showing first and the opener**: it scrolled with six balls; one mark
  against their best answer is the question those picks ask.
- **Three columns sideways**: the mark's words would not fit beside a name.

## Consequences

- A test or tool that reads the chart reads it inside `.pick-plan`; a pick row has one
  `.pick-row-badge`.
- The stylesheets lost the key and the wide chart's rules, which pays for the fold.

## Addendum (2026-12-07): showing first and the opener pick from the whole table

An iPhone walk found the show-first screen made no sense: one mark per ball, against their best
answer, doesn't say why. Showing first and Showdown's opener (against the bot and live) now pick
from a compact matchup table (`src/ui/series/pick-table.ts`): the player's remaining balls down the
side, theirs across the top, each cell the mark every screen uses (`setMark`, marks only, no
words), the legend once under it. A tap on a row chooses that ball (the chosen look, `choice.css`);
the one main action under the table plays it ("Show Storm", "Open with Storm"), busy while a live
pick is sent, with the clock above as before. Answering a shown ball is unchanged: one row a ball,
one tap, and the "Plan ahead" fold.

- **Choose, then play here.** An answer is one tap because its mark already says the whole
  question. Showing first is a choice across every column, so a stray tap must cost nothing: the
  table chooses, its action plays.
- **No ask line.** The banner says who shows ("You show first.", "Pick your opener; the bot picks
  at once."); the action names what to do, so the banner's second line went.
- **Fit.** A live Best of 5 draft (six a side) fits 390 × 664 with the clock, the banner, the
  table, its legend and the action, no scroll. Sideways the rows split into two halves side by side
  with the legend and action on one line (667 × 320 fits); a desktop keeps one column. The fit flow
  (`pick-fit-flow.ts`) failed on the one-mark rows before ("every kind of pick seen: expected
  [ 'answer' ] to strictly equal [ 'answer', 'open', 'show' ]": the table is what it now finds).
- **Live.** `live-draft-end.online.test.ts` plays Reveal (showing first on one phone, the answer on
  the other) and Showdown (both openers) through the table at 390 × 664.
- `pick-focus.ts` (the single mark against their best answer) is gone; flows pick through
  `pick-support.ts` (`pickBall`, `pickWith`), which taps the row and, on a table, its action.
