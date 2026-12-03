# 0102: The player's progress on their account

- Status: Accepted (2026-12-03), the owner's choices on the progress proposal of 2026-12-03 (all
  recommended options, two changed: "Your picks" follows the player exactly, and a session that
  ends without Log out wipes the device)
- Date: 2026-12-03
- Amends: ADR 0036 (once per device becomes once per player, where the player has an identity),
  ADR 0090 (the first series' state can come from the account; home waits for `/me` where it would
  otherwise jump), ADR 0069 (the privacy policy), ADR 0024's addendum of 2026-11-29 ("Your picks"
  is the player's, not the device's)
- Builds on: ADR 0052 (sessions, the frozen rulesets), ADR 0079 (accounts, Switch to it), ADR 0084
  (one read per answer, the call budget), ADR 0088 (only online series are stored), ADR 0092
  (`session_live`), ADR 0094 (online code in its own chunk)

## Context

Everything the game knew about what a player had seen lived in `localStorage`: the guided first
series, every ability tip, every What to watch card, every first-time coach and "Your picks".
Another device, another browser, Log out or Safari's 7-day wipe of script storage and it was all
shown again. Only `/me`'s `played` (an account that finished an online series) came from the
server.

## Decision

### What moves: facts

What the player has **seen** is a set of short facts (`src/app/progress-facts.ts`):
`first:graduated` / `first:done`, `hint:<id>`, `ready:<a>|<b>`, `chose:<way>`, `coach:<way>`,
`line:favoured`. Two copies merge by a plain union; the first series is a ladder (guided <
graduated < done, done wins). The device's own keys stay the working copy: the tips and the first
series read and write them as before and learn facts from the account (`absorb`), so offline play,
private windows and the browser tests are unchanged.

Stays on the device: the tip switches (ADR 0040), the Play box's rules, the held series and a draft
under way, the slow-frames line, the friend last picked, the caches. A device that learns
`line:favoured` stores it as said `elsewhere`, under no round of its own.

### Where: the profile

- `game.profiles.progress text[]` (at most 4,096) and `progress_generation`, read in `/me`'s one
  statement (`meOf`), for guests and accounts. No new call.
- `POST /api/v1/me/progress {generation, facts, reset?, tally?}`, served by the `/me` function (it is
  warm: `/me` is read every visit), one statement (`writeProgress`): the profile while its session
  is live, the write counted against `LIMITS.progress` (60 an hour, per player only), the facts
  unioned in under the row lock, written only when something is new, and never marking the player
  seen or touching `active_at` (so no trigger fires and nobody is poked). At most 850 facts and
  64 KiB a write; past 4,096 on the profile it answers `400 progress_full`.
- **"Show all tips again" resets the account**: `reset: true` empties the set and bumps the
  generation, guarded by the generation the device knew. A write under an older generation writes
  nothing and is answered with the new one; that device then drops its facts and adopts the
  account's.
- **A reset the account hasn't heard of yet waits on the device** (`progressSync.reset`): pressed
  before the page's `/me` answered, offline, or with the page closing, it is kept beside the
  generation it was pressed under and sent with the next write (with any tally; a reset write's
  facts are ignored), and meanwhile the account's set is never learnt back. If another device reset
  the account first (a newer generation), the device takes the account's set and drops its own
  reset. A device that never synced has no player's progress to reset: its own tips are all of it.
  The press reaches the online chunk as a moment (`tipsReset`), queued until the sync loads.

### Who

Anyone with a server identity: online guests and accounts. A device with neither keeps its facts
and sends them the first time it gets one. A guest that links keeps its user id; **Switch to it**
copies the guest's facts and tallies to the account in the switch's transaction, before the guest
is deleted (`copyProgress`).

### Log out, and a session that ends without it

Log out still clears every `ballbattle.*` key; the account keeps everything and the next sign-in
brings it back. **A session that ends any other way** (deleted from another device, swept, its
cookie gone) is treated the same: when `/me` first answers "nobody" (401) on a device that had a
player (`who-am-i.ts`'s `ended`), the page clears every `ballbattle.*` key and loads again where it
was (`progress-mount.ts`); a 401 met mid-action (making a guest, signing in) does the same
(`sessionEnded`, `online-device.ts`). After that load the device has no player of its own, so a
second 401 changes nothing: no loop. So progress made while nobody is signed in merges only into
the next identity on that device, and never carries a previous player's facts with it.

### "Your picks" follows the player, exactly

Profile's one read (`GET /me/record`) carries `picks: {rounds, favoured}`, one total on every
device:

- **Online rounds are counted from the series themselves**: the rounds of the player's counted
  series (`COUNTED`, as the record), grouped by ruleset, side and pairing in the record's
  statement (a few hundred rows at most, however long the history), each judged by the counter
  map **of that series' own ruleset**. The server imports no sim (ADR 0052), so every frozen
  ruleset carries `rulesets/r<N>/marks.json` (the favoured ball of each pairing that isn't even):
  `pnpm ruleset:freeze` writes it beside the bundle from now on, rulesets 15 to 26 were written
  from the counter map at each one's freeze commit, and `ruleset-marks.test.ts` checks today's
  against today's map. A missing file is `ruleset_missing`, never a fallback. Nothing is stored for
  online rounds, and a round watched on two devices is one row of `game.rounds`, so it counts once.
- **Bot rounds** never reach the server as series (ADR 0088). Each device counts its own finished
  bot series and keeps running totals under a random id it made (`{device, series, rounds,
favoured}`); they ride in the progress write it makes at that series' result, so no extra call.
  `game.pick_tallies (user_id, device)` keeps each device's row at its highest `series`: the key of
  a series is (device, its number on that device), so a double send, a retry and an answer out of
  order change nothing, and two devices are two rows. A series counts when it is decided on the
  page that played it (never a replayed link, never one already over when opened), against a bot,
  by today's marks, once per seed (`bot-picks.ts`). The main chunk only says a bot series was
  decided (`progress-moments.ts`); the counting is online code.
- **Bounded**: one row per device that sent in the last 180 days, at most 32 per player; the sweep
  folds a row idle for 180 days into the profile's `picks_rounds` / `picks_favoured`, and a 33rd
  device folds the longest idle in the same statement. A device folded away is the one way a
  device's totals could be counted twice, so a device that had been acknowledged and is then
  unknown is refused (`tally: 'unknown'`) and starts a new id carrying only the rounds it never
  sent. Deleted with the profile. One case is left: a write that reached the server, whose answer
  was lost, from a device that then wrote nothing for 180 days, is counted again under its new id
  (its last write's rounds). Closing it would need the server to remember every folded id, which
  is the unbounded storage the fold exists to avoid; the device would also have had to make no
  write at any later series' result in those 180 days.
- The old device tally (`ballbattle.picks`, which mixed online and bot rounds and couldn't be
  split) is dropped: online rounds are all on the server already, and bot rounds count from here.
- Profile shows an account's total from its record read, plus this device's bot rounds the server
  hasn't acknowledged yet. A guest has no record (ADR 0088), so a guest's card is this device's
  bot rounds and says so; signing in links the guest, whose online rounds then count too.

### Writes, and the cost (ADR 0084)

A device writes only when it has something new, at a series' result (the whole series' facts and
its tally), when the page is hidden (`visibilitychange`, the last moment every engine reports, a
tab closed or a phone locked alike; a `keepalive` fetch of at most one write, whose 64 KiB is the
route's own limit), right after `/me` when it
holds facts the account lacks, and after "Show all tips again". Never mid-fight, never on a timer,
no retry loop: a failed write leaves the delta for the next moment. About 2 writes per synced
player a day (6 at most): ~1.4% of a player's calls; at 1,000 daily players ~60k calls and ~24
credits a month on Pro in Sydney. `/me` and the write are one round trip each
(`round-trips.db.test.ts`); Profile's read stays one (the marks are files beside the bundle).

### Home while it waits

A device with the player hint but no first-series key (Safari's wipe, a second browser) would draw
the guided home, then the full one once `/me` answered. There the first series is pending: home's
Play waits for the who answer as it waits for `/me/match`, with its skeleton after 150 ms, and
decides locally if `/me` can't be asked (offline, failing, the online code didn't load, a build
without online play). Pending counts as done for everything else on home: a player with the hint
has most likely played. `/me` is asked on every online page load for this, also in a build without
the avatar (the same one question the avatar shares).

## Libraries and the platform

- `localStorage` can throw and Safari clears it after 7 days without a visit, never the HttpOnly
  session cookie: `/me` restores the facts.
- `fetch(..., {keepalive: true})` carries at most 64 KiB in flight and is dropped by some browsers
  when a whole window closes; it is a bonus write, never the only copy. `sendBeacon` is not used
  (`Origin: null` fails `guard`).
- Postgres: `after update of active_at` triggers fire only when that column is set; a
  data-modifying CTE's outer query sees the snapshot before it, hence `coalesce(written.…,
live.…)`; under read committed a concurrent `update` re-checks its `where` and recomputes its
  `set` from the newest row, so two unions both land.
- postgres.js binds a `string[]` as `text[]`; one statement per request (the pooler never answers
  pipelined queries).

## Bundle (ADR 0094)

The sync, the bot tally and Profile's picks are online code (about 1 kB gzipped). The main chunk
keeps the holders' `absorb`/`forget`, the pending state and the three moments. To stay inside both
budgets without raising them, three pieces of online code that sat in the main chunk for one
helper each moved out: the Friends text (the tab bar's label now lives in `tabs.ts`, the badge's
count in `inbox-views.ts`) and the Friends loading states (home's Play row imports `unseen.ts`).
The main chunk is 1.6 kB smaller than before; all scripts stay under 207 kB. The account's "Show
all tips again" then took the last of the scripts' headroom (2 bytes spare on 2026-12-04), found
by simplifying this ADR's own code rather than raising the budget: the reset rides in the ordinary
write, one rule keeps a reset until the generation moves on, the close-time write keeps the one
cap the route already has (no smaller `keepalive` cap; the route's 64 KiB is Fetch's), the page
writes on `visibilitychange` alone (no `pagehide`), the moments share one queue, and the loading
picks card is `inert`. The settings panel's own chunk (#309) then cost the scripts about 0.7 kB
more; the bytes were found in older code rather than the budget (#314: the counter map's entries
as one call each, whole circles and `TAU` in render, `newButton`, one `clamp01` and `easeOut`),
about 0.9 kB. The hit effects (#312) then took most of it back: with this ADR built the scripts
have 17 B of their 207 kB left (2026-12-04). The next addition to any chunk needs bytes found
first.

## Consequences

- A player's tips, coaches and first series follow them to every device they sign in on, and
  survive Safari's wipe; "Show all tips again" resets them everywhere.
- Profile's "Your picks" is one number on every device and counts online rounds from the start of
  the player's history.
- Two new columns' worth of rows per player (2-12 KB of facts, a few tally rows), deleted with the
  profile; the privacy policy says so (3 December 2026).
- A new kind of fact names its count bound in its pull request (the 4,096 cap).
