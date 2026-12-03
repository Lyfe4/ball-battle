# 0024: Player-facing text and colours stay in the ball definitions

- Status: Accepted (closes audit finding L7 as won't-fix)
- Date: 2026-11-05
- Amended by: ADR 0102 ("Your picks" is the player's: online rounds from the series, bot rounds from each device)
- Amended by: ADR 0073 (a level's odds in words, a band's middle, never a measured rate); addendum of 2026-11-29 (upsets, a fair loss, Your picks)

## Context

The 2026-11-05 audit (L7) noted that `src/sim` holds text and colour that only players see: each
`BallDefinition`'s `name`, `description` and `color` (`src/sim/types.ts`), and every counter-map
entry's `reason` (`src/sim/counter-map.ts`). The bot needs the counter map's sides, not its prose,
and nothing in a fight reads a colour. The audit suggested moving them to a render/ui-side table
keyed by ball id, in case the sim is shared with a server.

## Decision

Leave them where they are, and record why.

- **They can't change a result.** `step`, the bot and the series rules never read them.
  `ruleset.test.ts` hashes results only, and the known match results (ADR 0023) hash worlds and
  events, neither of which contains them, so a copy change needs no ruleset bump. Determinism
  (ADR 0001) is untouched: they are constant strings.
- **A server can ignore them.** Verifying a series needs ids, stats and hooks; the text costs a
  server a few kilobytes and no logic.
- **A ball is one file** (`defineBall`, one file per ball in `src/sim/balls/`). A new ball
  today is one file plus its counter-map entries, and its description sits next to the stats it
  describes, so the two are reviewed together. Splitting would churn all 11 ball files and both
  counter-map data files, add a second table that every new ball must remember, and need a test
  that the two tables cover the same ids. That is real cost for no change in behaviour.
- The UI already reads text and colour only from the definitions and the counter map
  (`src/ui/balls/matchups.ts`), so there is one source and nothing to drift.

## Consequences

- Positive: no churn; a ball stays one reviewable file; copy edits stay outside the ruleset.
- Negative: `src/sim` holds some strings that have nothing to do with simulating, and a server
  bundle carries them.
- Revisit if the game is translated (text would then need a table per language keyed by id), if
  a server bundle's size starts to matter, or if a field like these ever feeds a decision in the
  sim, at which point it is no longer presentation.

## Addendum (2026-11-29): upsets, a fair loss, and "Your picks"

The owner's decision (2026-11-29, the series-luck study's "presentation fixes"): make a loss read
as fair without changing any rule, in every series (against the bot, live and by turns). All of it
is read from the counter map's marks, so the rule above still holds: the text says "favoured" and a
level's odds in words (ADR 0073), never a measured win rate of a ball or a pair.

- **A round upset**: the ball the map favours (`matchupOf`) lost the round. An even pair or a
  mirror never is one, and neither is a round decided by sudden death: a seeded coin decided it
  after three draws, so no ball beat the odds. Shown as "Upset!" leading the round's line in "How
  it was won" (`match-story.ts`, the one round result between rounds and at the end), and in the
  track's sentences for screen readers.
- **A series upset**: the series was played out (a forfeit never is one) and won by the side whose
  balls were favoured in fewer of its rounds. Each round played counts once for the side its mark
  favours (a sudden-death round too: the picks were made, whatever decided it); a side favoured in
  as many rounds as the other, every round even included, makes no upset. Shown as "Upset!" over
  the result sticker (`series-result.ts`).
- **A fair loss**: the same rule from the loser's side. When the player lost a series their picks
  were favoured in more of, one calm line under the sticker: "Your picks were right. Unlucky this
  time." A win says nothing more than Upset!.
- **Only today's ruleset**: the marks are today's map, and any change to its sides bumps
  `RULESET_VERSION`, so a series of another ruleset shows no upset and counts nowhere.
- The rules are pure (`src/ui/series/upsets.ts`) and the panel is shared by the bot series and
  online series (`series-panel.ts`), so every mode shows the same thing.

### "Your picks" on Profile: on the device, not the server

Profile shows "Your picks: favoured in X% of rounds" (the share of finished rounds in which the
player's ball was the one the map favours, with the round count). The ask was server-side stats for
accounts, local for guests (ADR 0088). It is device-local for everyone, because:

- **The server can't read the marks.** `src/server` imports only types from `src/sim`, and plays a
  series only through its ruleset's frozen bundle (`rulesets/r<N>/sim.mjs`), which never exports
  the counter map and is never rebuilt. Adding the map to the server would be a second copy of it
  outside the ruleset's freeze, or a stored per-round mark (a migration, against ADR 0088's
  "nothing new is stored").
- **Most rounds are against the bot**, which never reach the server (ADR 0088). A server tally
  would count only online rounds; the device sees both.
- **No request** (ADR 0084): the card reads `localStorage` as Profile opens.

How it counts (`src/app/pick-tally.ts`): when the series screen shows a finished round (not mid
fight), that round counts once for this device, known by its balls, place and seeds, so a reload, a
replayed link, a resumed series or Watch again never counts it twice (the newest 400 round keys are
kept; watching a round again from further back than that would count it again). Storage that is
missing or throws counts nothing. Forget me and Log out clear it with every `ballbattle.*` key.

**Guests see it too.** Profile exists in builds with accounts (ADR 0081), where a guest's Profile
says "Playing on this device"; a device tally is exactly as true for a guest as for an account, and
costs no request, so it shows on both, under the record for an account and above Sign in for a
guest. In a build without accounts (production until launch day) there is no Profile, so it shows
nowhere yet; the upsets and the fair-loss line show everywhere.
