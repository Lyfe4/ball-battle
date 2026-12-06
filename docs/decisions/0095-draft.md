# 0095: The draft: lineups picked in turns, a ball taken gone for the other side

- Status: Accepted (2026-11-29); phase 1 built: offline against the bot; phase 2 built: the live
  draft (addendum of 2026-11-29, below)
- Date: 2026-11-29
- Builds on: ADR 0010 (counters from mechanics), ADR 0017 (series), ADR 0019, 0021, 0035 (the
  formats), ADR 0022 (rulesets and verification), ADR 0042 (reload), ADR 0048 (series length),
  ADR 0052 (the sim's public API), ADR 0073 (the levels), ADR 0083 (ranked), ADR 0090 (the first
  five minutes)
- Measured in: `proposals-skill/README.md` and `proposals-skill/RANKED.md` (git-ignored, ruleset 24)

## Context

A player who always reads the marks beats one who picks at random in 61.5% of Best of 5 Reveal
series. Most of the luck is in the format, not the fights: with blind lineups your five balls hold
a favoured answer to what the other side shows only about half the time. The measurement of every
format we could think of (RANKED.md) found one lever far ahead of the rest: **a draft**. Both sides
pick their balls in turns from one pool, seeing each other's picks, and a ball taken by one is gone
for the other. The rounds after it are played as today. Draft 6, Best of 5 is 69% for the reading
player today and about 75% once ruleset 26 strengthens the strong counters, with the same four
fights. The obvious move ("take a ball that beats theirs") pays, so casual players gain too.

## Decision (Calvin, 2026-11-29)

1. **Lineups are drafted for live and casual play**; the rounds after the draft are unchanged
   (Reveal or Showdown). Play by turns keeps blind lineups. The Blind format stays as it is: it
   sets an order, so it never drafts.
2. **Casual draft: 6 balls each, Best of 5.** One ball more than the series plays, so the last
   round is a pick too. A Best of 3 drafts 4 (the same rule: one spare).
3. **Ranked later is the same system with more switched on**: draft 8, show two, best of 3 fights
   a round. Not built; the series rules are shaped for it.
4. **Phase 1 is offline against the bot.** Live friend matches stay blind until phase 2 brings the
   online draft.

### The rules (`src/sim/draft.ts`, `series.ts`, `series-decode.ts`, `series-verify.ts`)

- `SeriesSetup.lineup`: `'blind' | 'draft'`, absent is blind (every series and link before this).
  A draft names its `draftSize` (4, 6 or 8, larger than the length); its lineups `a` and `b` are
  each side's picks **in the order made**.
- **The order is a snake**: first, other, other, first, first, other, ... A coin toss picks who
  drafts first, and **the other side shows first in round 1**: the first pick is paid for with the
  first show, as measured. One toss for both: `firstDrafterOf(setup)` is the side that
  `firstToShowOf(setup)` does not name, from the series seed (a server series: its toss seed,
  which a draft now needs in Showdown too).
- With the snake and the toss, the two lineups say who picked what when, so **nothing else is
  stored**: a verifier replays every draft pick from them. Against a bot, side B must be the bot's
  own draft against side A's picks (`isBotDraft`), like a blind bot's lineup from its seed.
- **Every round with more than one ball left a side is a pick** (`pickedRoundsOf`): a blind
  lineup's last round has none, a draft's spare ball makes it one. Reveal alternates and Showdown's
  winner shows, as before.
- **Ranked's round rules are in the type, not played**: `showTwo` and `fightsPerRound` are read
  only at their defaults (false, 1), stored as none, and anything else is refused ("not played
  yet") rather than played as something else. When ranked is built they become rules like
  `bestOf`, with their own verification.
- The decoder refuses a draft without its size, a size not above the length, a ball in both
  lineups and a drafted Blind series. The draft is a series rule, not a fight: **no ruleset
  bump**. The fingerprint and every known result are unchanged (`ruleset.test.ts`,
  `golden.test.ts`), and a blind series reads, plays and verifies exactly as before.

### The bots (`src/sim/bot-draft.ts`)

Each level weights the pool for every draft pick from the same counter map the game shows, at its
levels' odds (`mapOdds`: 70 / 60 / 50), drawn on a stream of its own (the level's salt and a draft
salt, the pick's index), so a pick is a pure function of the series seed:

- **Easy**: close to random, with some sense: a ball that beats one of theirs a third of the time
  (`EASY_COUNTER_SHARE`), any ball otherwise.
- **Normal**: counters what it sees: its best ball against their picks so far (counters less
  exposure) three times in four (`NORMAL_DRAFT_SHARE`), any ball otherwise.
- **Hard**: counters and covers its weaknesses: counters to their balls, the counters to its own
  balls it takes away from them, and how much better its lineup answers the pool still open (the
  Smart player of RANKED.md, whose draft measured 69%).

The first bot (old links only) never drafts; a drafted series against it is refused. In the
rounds every level plays as it always has (Hard's search handles six balls a side).

### The screen (`src/ui/series/draft-step.ts`, `screens/series-draft.ts`)

- `?mode=bo5&fmt=reveal&step=draft`, its own screen key (`series-draft`) and a task shell. Both
  trays (yours and the bot's) at the top, whose pick it is ("You won the toss: your pick first",
  "Your pick · 3 of 6", "Normal bot is picking…" with the waiting ball), the pool (the shared ball
  grid), and one main action.
- A tap **chooses** a ball, the main action **takes** it ("Take Frost"), so a stray tap on a phone
  costs nothing; a taken ball is greyed with whose it is ("Yours", "Bot's").
- **Every pool ball wears a hint**: its best mark against the bot's picks so far (a counter to
  take), else its worst (one of theirs beats it), in the marks every screen uses (▲▲ ▲ ▼ ▼▼,
  `marks.ts`), with the matchup tip naming both balls. Even balls stay blank, as in every grid.
- **Pick for me** chooses the ball the Hard bot's reading would take from the player's side.
- **The bot's pick lands after a beat** (`BOT_PICK_MS`, 900 ms), never instantly; it is timing,
  not motion, so reduced motion keeps it. The finished draft goes **straight on to round 1's
  pick** after a shorter beat (`DRAFT_DONE_MS`), in the draft's history entry (Back from round 1
  leaves the setup, as from a blind lineup's answer). Round 1 doesn't toss a coin again: the
  draft's toss already decided it.
- The level can change until the player's first pick (the draft starts again under it, since the
  bot's picks depend on it); after that it is plain text.
- A draft survives a reload (`series-save.ts`, ADR 0042): its rules and both sides' picks, put
  back only when the picks replay through the rules and the bot's are its own.
- A drafted series' Rematch and New series open a new draft: its lineups were drafted on its own
  seed, so they can't be kept on another.
- Links write `draft=6` beside both lineups; a link without it is blind.

### What to play and the first five minutes

- **What to play and the vs Bot setup have "Picking: Draft · Blind"**, for Reveal and Showdown
  against the bot, **Draft by default**, remembered like the other choices
  (`ballbattle.playPicking`). The Play box says "Best of 5 · Reveal · Draft". The vs Bot setup's
  main action says "Start draft".
- **The guided first series is unchanged**: blind, with Pick for me (ADR 0090), its tuning as it
  was. The draft is introduced after it: a line on the "New: more ways to play" card, the "New"
  tag on Draft in What to play until a draft is played, and **a coach on every device's first
  draft** ("How a draft goes: Pick in turns. A ball they take is gone for you. Pick balls that
  beat theirs."), including players who were past the first series before the draft existed.

## Phase 2 (online live draft), as planned (built: see the addendum)

- **A ruleset whose frozen bundle knows the draft.** The server verifies a series only with its
  ruleset's frozen bundle (ADR 0052), and `rulesets/r24/sim.mjs` predates the draft: a drafted
  online series needs the first ruleset frozen after this merges (r25 or later).
- **`game.starts` becomes a draft**: picks in turns with a clock (about 10-15 s a pick, 12 picks),
  each pick written and settled on read like today's round picks, a pick running out taken at
  random by the server, the toss from the start's own seed; presence and the sweep as for a live
  match.
- The draft screen fed by the series read and pokes instead of the bot; Leave and forfeit during
  the draft (who loses a draft nobody finished: `start_missed`'s rule); the rematch's draft.
- By turns stays blind (decision 1); if it ever drafts, picks in pairs to cut the hand-offs.
- Live timers, `attemptWatchMs` and the online flows (`*.online.test.ts`), privacy unchanged.

## Consequences

- A new player's first Play after the guided series is a draft against the Normal bot: one more
  screen before the first fight, about a minute against the bot.
- The draft adds a screen state, a step, a save and a link form; each has its tests
  (`draft.test.ts`, `bot-draft.test.ts`, `series-drafted.test.ts`, `draft-session.test.ts`,
  `draft-play.test.ts`, `no-dead-end.test.ts`, `history-rules.test.ts`, the browser flows in
  `src/flows/draft-flow.browser.test.ts`).
- Measuring the draft with real players (is it fun, how long it takes) is the next input to
  ranked.

## Addendum (2026-11-29): phase 2 as built, the live draft

Live friend and link games (Reveal and Showdown) and their rematches now draft instead of picking
lineups at once. Play by turns stays blind (decision 1).

### The rules on the server (`src/server/start-draft.ts`, `draft-clock.ts`, `start-settle.ts`)

- **A start drafts when today's ruleset can.** `openStart` asks the current ruleset's frozen bundle
  for the draft's rules (`draftOrder`, `firstDrafterOf`, `draftSizeFor`); ruleset 26 is the first
  frozen with them. Under a bundle without them (ruleset 25 and older) a start picks lineups at once
  as before (ADR 0080), so nothing is ever refused half-way. A start made before the deploy keeps
  its own way (`draft_size` null) to the end.
- **The plan is fixed at the agreement** (`20261129120000_start_draft.sql`): the series' id and seed
  key (`series_key`, `key_id`), so the draft's toss **is** the series' own toss seed: the side it
  does not show first drafts first (`firstDrafterOf`), and round 1 never tosses again (the live
  series' first pick opens at its start, `firstPickOpensAt(…, drafted)`, so no coin shows). A
  drafted series has a toss seed in Showdown too (`seriesSeeds`' `drafted`), as the decoder wants.
- **The clock** (`api/start.ts`): **12 s a pick** (`DRAFT_PICK_MS`; 20 s since the 2026-11-30 later addendum), the first 6.5 s longer (the coin toss, 2026-11-30 addendum)
  (`DRAFT_LEAD_MS`: the other phone learns of the start and the toss is read). Twelve picks at
  most 2 min 24 s in Best of 5; the offline draft's picks take 3 to 8 s with the hints to read, and
  the round picks' 30 s is for a choice that is played at once, not one of twelve. Both players must
  open the draft within **30 s** of the agreement (`DRAFT_ARRIVE_MS`).
- **Every pick is written and settled like a round pick**: a pick is `{pick, index}`, written by one
  statement guarded by the pick count (a retry, a double tap or a stale tab changes nothing; out of
  turn is `not_your_turn`, a ball not in the pool `bad_request`). What the clock decided is settled
  first, on every read, on a pick and in the sweep (`startsToSettle` also finds a pick that ran
  out): a pick that ran out is taken **at random as of its deadline**, the next pick's clock
  starting from that deadline, by its own seed (HMAC of the series' key, purpose `draft`, the pick's
  index: the same ball on any host, never stored or revealed: the pick itself is public), and kept
  in `draft_auto`. Every time is the database's `now()`.
- **Who loses an unfinished draft**: `start_missed`'s rule. A player who never opened the draft
  by the arrival deadline loses: the clock takes every pick left at once so the series exists, and
  it is forfeited (nobody wins when neither opened it). Otherwise the clock finishes it pick by
  pick and the match plays.
- **Leave match** during the draft (`{leave: true}`) forfeits it: every pick left is taken, the
  series made and lost by `left` by the leaver, whoever had opened the draft by then (never a
  `start_missed` win for the leaver); a Leave just after the last pick loses the match it made. Back only leaves the screen: the draft goes on, home leads back.
- **The last pick makes the series**, with `lineup: 'draft'`, its `draftSize` (`game.series.
draft_size`) and each side's picks in order, both players marked present (they were on the
  draft), so its first pick phase opens at once.
- **Pokes**: a new trigger on `draft_picks` pokes both players' `match` channel, as the start's
  other moves do.
- **The draft's order and pool are today's ruleset's**, read from its bundle on each read and
  pick, not stored on the start: a deploy that changes the ruleset mid-draft (a draft lasts at
  most about 2.5 min) would play the rest under the new one. The series records its ruleset as
  every series does. Storing the ruleset on the start is the fix if that ever matters.
- **One live match per player and one game per pair** are unchanged: a drafted start is the
  players' live match from the Accept, as before.

### The screen (`src/screens/start-lineup.ts`, `start-draft-view.ts`, `ui/series/draft-step.ts`)

- The offline draft screen, seat-neutral: the player's balls are side A whoever drafted first, the
  friend named in the trays, the taken notes ("Jo's") and the hints ("against Jo's picks"); Pick for
  me as offline; the waiting ball while the friend picks; the turn line with the seconds left
  ("Your pick · 3 of 4 · 9 s"). Take is a request (`busyOnClick`); a refusal because the draft
  moved on reads again; a failure is the one failure card with Try again, the draft back after it.
- Fed by the start's reads and the Realtime poke (the lineups' pace: on a poke, a 10 s safety
  read, just after a deadline; every second with the socket down); drawn again only when a pick or
  the seconds change. A cold link shows the start's skeleton, as the lineups did.
- Leave match is the series' own Leave confirm (`leave-confirm.ts`), in the danger look, apart.
- The words: the friend's card says "Accept, then take turns picking 4 balls each from one pool",
  the lobby "Once they accept, you take turns picking, 12 s a pick"; a start the clock made says who
  never opened the draft.

### Tests

`draft-clock.test.ts` (the clock, pure), `start-draft.db.test.ts` (turns, double taps, two hosts at
once, a pick after its deadline, the clock on read, the sweep's part, start_missed, Leave, the toss
and the series made), the rematch's draft in `rematch.db.test.ts`; `starts.db.test.ts` keeps the
lineups at once for a start made before the draft (`asBlindStart`). Online:
`live-draft.online.test.ts` (both phones by poke and blocked, a pick running out),
`offline-lineup.online.test.ts` (flight mode mid-draft), `coin-toss.online.test.ts` (no second
toss), and every flow that played a live match now drafts (`draftTogether`).

## Addendum (2026-11-30): the hints in full, the coin toss shown, a pick the clock took

Calvin asked for the hints to say what they mean, for the toss to be seen, and for a pick the clock
made to be told. Shared by the bot's and the online draft (`ui/series/draft-step.ts`).

- **Every pool mark names its ball.** A pool ball's mark (its best against their picks so far,
  else its worst) now has a small drawing of the ball it is against beside it
  (`BallGridState.marks.againstBall`, `.ball-tile-vs`); the tile's name and tooltip already said
  it in words.
- **A chosen ball against each of theirs.** Choosing a ball (before Take) puts its mark under each
  of their balls in their tray (▲▲ ▲ = ▼ ▼▼, the marks every screen uses), and a line under the
  trays says it in words: "Frost beats 2 of theirs · loses to 1" (`app/draft-hints.ts`,
  `ui/series/draft-hint-view.ts`, `versusLine`). Even shows "=" here, since the row is about every
  one of theirs. The room for the marks and the line is kept when empty: a tap moves nothing.
- **Threats.** Each of their balls that beats one of the player's picks wears a ring in the
  unfavoured colour and a "!" (`danger` in `symbols.ts`, so the legend explains it), and is read
  as "Kraken, beats your Frost and Titan".
- **The coach** of the first draft is now a short legend: turns and the pool, what ▲ and ▼ mean,
  and what a tap and "!" show.
- **The coin toss, shown.** Before the first pick the series' own coin (`coin-toss.ts`, ADR 0061)
  plays over the pool (an overlay, so the pool never moves when it goes), with the draft's words:
  "You pick first", or "Bot picks first, so you show first in round 1" ("Jo picks first, …"
  live). Nothing can be taken while it plays ("Wait for the toss"); the turn line asks "Who picks
  first?". Against the bot it flips as the draft first shows (once per draft, by its seed) and the
  bot's first pick waits for it; live it is timed from the first pick's deadline on the server's
  clock (`draftTossOf`): "Get ready" for 3 s after the start, the 2 s flip, the 1.5 s hold (the live series' own toss,
  ADR 0061), so it ends exactly when the first pick's extra time does: `DRAFT_LEAD_MS`, 5 s before,
  now 6.5 s, so a phone that arrives a few seconds late still sees the coin. On both phones together. A
  phone that arrives late joins the flip where it has got to, or sees it over. Reduced motion is
  the coin's own: still, a "?", fading to the winner's face.
- **A pick the clock took** is told to its player for 3 s in the turn line, a status read out:
  "Time's up: picked Frost for you", with the seconds left when the next pick is theirs too.
- **Fits** 390 × 664, the sideways 812 × 375 and 667 × 320, and 1920 × 1080 (`draft-flow.ts`
  checks the trays, the turn and the pool's first row above the main action, and that neither the
  coin going nor a choice moves the pool).

## Addendum (2026-11-30, later): the last pick's freeze, 20 s a pick, whose pick it is

Calvin tested the live draft on staging: at the last pick the draft froze, round 1 never began,
and "That didn't work" followed; and 12 s a pick was too fast, with whose pick it was easy to miss
on a phone, above all the second of two in a row.

- **The freeze.** The last pick made the series and wrote its lineups into the start's
  `draft_a`/`draft_b` (`markMade`, shared with the lineups picked at once), and the start's view
  sent them as the player's lineup so far (`StartView.draft`). The page reads that as a lineup of
  at most 5 balls (`lineupOf`), so in a Best of 5 (6 balls a side) every answer after the last pick
  failed to decode: the pick's answer was dropped, each read after it failed, and the page never
  went into the match (staging: both series made, one never started and one started 35 s late by a
  reload, lost by `disconnected`). A Best of 3 draft (4 balls) fitted. **Fix**: a drafted start's
  view has no lineup so far (`draft: []`, its balls are `drafted.picks`), which also mends a page
  already open; and a pick whose answer doesn't decode reads again instead of doing nothing (the
  failure card with Try again if that can't be read either).
- **Why the tests missed it.** Every database test sent a Best of 3 (`sendLive`), and every online
  flow's device had chosen Best of 3 against a friend (`online-device-support.ts`), so only 4-ball
  drafts ever ran; and the database tests read the server's answer as JSON, never through the
  page's decoder. Now `start-draft-end.db.test.ts` drafts both sizes with either player picking
  last, decodes every answer with `decodeStartView` and reads round 1 started, also when the clock
  takes the last pick; `live-draft-end.online.test.ts` does the same on two phones at Best of 5
  (shown to fail before the fix: "The draft never finished").
- **20 s a pick** (`DRAFT_PICK_MS`), the first still `DRAFT_LEAD_MS` longer for the coin. Every
  pick's clock starts when the one before it is made (or ran out), so the second of two in a row
  has its own whole 20 s, pinned by a test. Twelve picks are at most 4 min in a Best of 5. The
  lobby says "20 s a pick" (from the constant).
- **Whose pick, impossible to miss** (`ui/series/draft-turn.ts`, `app/turn-alert.ts`), against the
  bot and live alike:
  - the turn line is a banner, sticky at the top of the page so the pool scrolls under it: "Your
    pick", or "Your pick: 1 of 2" and "2 of 2" when the snake gives the player two in a row, in
    the player's pick colour (the second accent); "Bot picking…" or "Jo picking…" quiet, with the
    waiting ball. The coin's words still say who won the toss. A screen reader hears the turn
    change (a status) and never each second;
  - live, a bar and the seconds run down under the words, the warning colour (the accent) for the
    last 5 s: on the player's pick the whole banner turns it;
  - the pool is ringed in the pick colour on the player's pick, and its balls' drawings dimmed on
    theirs (the names keep their contrast);
  - as a pick becomes the player's: a short sound (`yourTurn`, three notes up, only with sound on)
    and a short buzz on a phone that can (`navigator.vibrate`, never with Reduce motion); the
    second of two in a row is the same turn, so it sounds once;
  - in the background the tab's title is "Your pick!" while the pick waits, its own title back as
    soon as the page is seen or the pick is gone.
    Its height never changes with the turn (Pick for me's room is kept, the words on one line), and
    the trays, the banner and the pool's first row still fit above the main action at 390 × 664,
    812 × 375 and 667 × 320 (`draft-flow.ts`). Screenshots: `proposals-draft3/`.
- **"Favoured", never "beats"**: the chosen ball's line under the trays says "Frost favoured vs 1
  of theirs · weak vs 1", a threat is read "Kraken, favoured vs your Frost", and the coach's legend
  says the same (ADR 0024's words).

## Addendum (2026-12-03): the draft on a desktop

The approved design (option B of the desktop review): on a desktop (`(min-width: 64rem) and
(min-aspect-ratio: 5/4)`) each side's picks are a column of big cards either side of the pool,
yours on the left, theirs on the right, two cards a row, each with its ball at 64 px and its name
("Pick 3" while empty). Whose pick it is sits over the pool, the mode line across the top, and the
main action at the bottom centre, sticky, at most 22 rem wide. Under your cards the chosen ball's
line, under theirs how it fares against them; the first draft's coach under your line. The trays'
box steps aside (`display: contents`, `draft-desktop.css`), so nothing in the DOM moves and a
phone and a phone turned sideways keep their layouts unchanged.

- Every part keeps its room as it changes: an empty card keeps a ball's, the chosen ball's line
  four lines (the most any ball's takes at that width), the line under theirs two, and the mode
  row the level button's height, so choosing a ball, the coin and a pick landing move nothing
  that was not already moving before (layout shift measured at 1280 × 800, 1440 × 900 and
  1920 × 1080: only the pool tiles' own notes).
- The hint marks sit in each card's top-right corner, the danger "!" in its top-left, with the
  ring around the card. The side due to pick is outlined in the pick colour.
- `draft-flow.ts` checks on a desktop that your column is left of the pool, theirs right of it,
  both start level and each card's ball is 64 px.

## Addendum: the first draft's coach in a live draft too (2026-12-06)

"How a draft goes" showed only in a draft against the bot, so a player whose first draft was a
friend's live draft never saw it. It now shows on a device's first draft, bot or live (one
`takeDraftBox` per device; a live draft takes it even before the guided first series, since a
friend's challenge can come first). The words already name nobody's seat ("A ball they take is
gone for you"), so they are the same.

- **When:** from the moment the live draft opens, which is the coin toss's lead (about 6.5 s before
  the first pick's clock runs), so it is read before any pick is due; it settles at the player's
  first pick, as the bot draft's, keeping its room, so nothing moves.
- **Where:** its place in the bot draft, between the rules line and the trays, its notch at the
  trays. On a phone held upright (390 x 664) it covers nothing and leaves the turn banner with its
  clock, the pool's first row and the main action in view (the live-draft online flow checks all
  four, and that nothing moves as it settles). Sideways it sits under the main action, a scroll
  away, as the bot draft's does: the left column is already taller than the screen there.

## Addendum: the draft on a phone held sideways (2026-12-07)

Sideways (the beside layout, ADR 0067) the left column was taller than the screen: the rules line
and the bot's level (73 px), the trays, the turn banner and the main action ended at 383 px of 375
at 812 x 375, and the main action was wholly off screen at 667 x 320; scrolling the pool to a ball
at its foot also scrolled Take away. Two layouts were mocked up in the real styles: the rules
line over the pool, and under the main action; a sticky action alone was ruled out by measure (stuck
at the foot of a 320 px screen it covers the banner). The first is built, with the action sticky
under the banner; a desktop and a phone held upright are unchanged.

- **The rules line over the pool** (`draft-step.css`): "Best of 5 · Reveal · Draft" and the bot's
  level sit at the top of the right column, on one line where it fits, as a desktop has them
  across the top. The left column is the player's: the trays (from the top, across the rules
  line's row and the next, so the pool's top follows the rules line alone), the turn banner, the
  main action, then any coach, Leave match and the chosen ball's line. At scroll 0 the main action
  is at 250-298 px at both sizes, bot or live (the live banner's clock adds 14 px), and the pool's
  first row stays whole (136-224 at 812 x 375, 161-249 at 667 x 320). Putting the line under the
  main action showed more of the pool but hid the level choice below the fold.
- **The main action sticks under the banner** as the pool scrolls: the banner already sticks at
  the top; beside, its height is fixed (`--draft-turn-height`, from Pick for me's room, plus the
  seconds' line live) and the action sticks right under it, so a ball chosen at the foot of the
  pool is taken without scrolling back. Nothing moves when a ball is chosen or a pick lands: the
  level keeps its button's room as it turns to words, the coach keeps its room as it settles.

Tests: `draft-fit.ts` (the draft flow at 812 x 375 and 667 x 320, the landscape projects) checks
the main action in view at the coin toss and the start (the first draft's coach up), and the main
action and the banner wholly in view after every choice and every pick, wherever the page has
scrolled; `coin-toss.online.test.ts` holds its two phones sideways (667 x 320 and 812 x 375) and
checks the main action, the banner and the pool's first row in view through the live toss, the
coach and a pick (`draftOutOfView`). Both were seen failing on the old stylesheet ("the main
action", 335-383 of 320 and 375). The frame check (`frame-anchors-flow.ts`) now reads the leftmost
part under the header in its flow, not only the next one, so two columns pass where the left one
starts at the row's edge. Photos: `proposals-design2/built/fixes-7dec/` (git-ignored).

## Addendum: the comparison above Take, and the status bar's strip (2026-12-06)

On a phone held upright the chosen ball's marks against their picks sat in the trays at the top,
while the eye was on the pool and Take at the bottom: once the pool scrolled, the comparison was
off screen. Two layouts were tried on a phone (`proposals-phoneux/`, git-ignored: a strip above
Take, or the trays docked above it); Calvin chose the strip.

- **The versus strip** (`versus-strip.ts`, `versus-strip.css`), in the sticky footer just above
  Take, bot and live, on a phone held upright or sideways: on the left the chosen ball's drawing
  and name (or "Tap a ball to compare"), on the right their picks so far in their slots, each with
  the chosen ball's mark under it (the marks every screen uses) and the "!" with its ring on one
  that beats a ball of the player's. Upright it comes with their first pick (before it there is
  nothing to compare), growing the footer up over the pool, so nothing in the page moves; after
  that its height never changes with a choice or a pick. The turn banner with its clock stays stuck
  at the top, so whose pick it is, the seconds, the comparison and the main action are all on
  screen while the pool scrolls between them.
- **Sideways** the footer sticks under the banner, so the strip keeps its room from the start (Take
  never moves down as their first pick lands) and is one 22 px row: each of theirs with the mark
  beside it, no name (Take says it). The footer's top padding goes and, stuck, it sits 4 px under
  the banner. At 667 x 320 with the live clock Take ends at 317 px (a two-line strip ended it at
  344).
- **One place for it.** On a phone their tray keeps only their picks: its marks, "!" and ring go to
  the strip, and the line in words under the trays is read out (a live region) but not shown. The
  strip is the eye's copy of what the trays' slots already say in words, so it is hidden from
  screen readers. The pool's marks are unchanged.
- **A desktop is exactly as it was** (Calvin: "Keep the PC draft exactly as it is today"): no strip;
  the cards keep their marks, "!" and the line under theirs. Photos of a draft on a fixed seed (at
  the start, a ball chosen after two picks each, scrolled) at 1280 x 800 and 1920 x 1080, before and
  after, are identical pixel for pixel, but for the stuck banner when scrolled (12 px from the top
  instead of 8, the status bar's fix below).

**The status bar, still pink on an iPhone.** The page-colour strip over the stuck banner (the
2026-12-01 fix) was the banner's `::before` with `pointer-events: none`. iOS 26 Safari tints its
bars from what it finds by hit-testing at the top edge; a hit on a pseudo-element reports its
element (the pink banner), and `pointer-events: none` lets the hit through anyway. The strip is now
an element of its own, `.draft-top-strip` (fixed, full width, the page colour, hit-testable, over
the banner's level) and at least 12 px tall (`max(var(--space-gap), safe-area-inset-top)`; the 8 px
gap was within the depth Safari samples), still no taller than the page's own top padding.
`draft-banner-flow.ts` checks that the element at the top centre is that strip and that it takes
hits. Not verifiable off a real iPhone.

Tests: `draft-fit.ts`' `checkVersus` (the bot draft at every project size, after every choice and
every pick: on a phone the strip in view just above the main action with a mark by each of theirs
and their "!", no tray marks; on a desktop the cards' marks and line, no strip), `draftOutOfView`
(live, upright and sideways: the strip in view just above the main action) and
`live-draft.online.test.ts` (a ball chosen on the second phone shows its mark against the first
phone's Storm). They were seen failing on the stylesheet before ("the strip: expected null", "the
trays' marks only in the strip: got 6").
