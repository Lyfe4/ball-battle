# 0103: The lean pass: fewer calls, data that goes, a sweep that stays flat

- Status: Accepted (2026-12-04), the owner's choices on the cost proposal of 2026-12-04 (every
  recommended option; the live heartbeat kept at 2 s)
- Date: 2026-12-04
- Amends: ADR 0099 (presence pings only while a friend is online, and coming online pokes friends
  heard from within 330 s; the inbox's safety read 300 s; the sweep reads only live rows), ADR 0069 (the privacy policy: what is deleted, and when), ADR
  0084 (the cost per player-day; a note there), ADR 0095 phase 2 (the draft reads only at its
  clock's moments while pokes are up)
- Builds on: ADR 0052 (the sweep, the hosted projects), ADR 0053 (the 2 s live heartbeat, kept),
  ADR 0068 (migrations, expand only), ADR 0082 and 0092 (pokes, server-sent only)

## Context

Measured locally on 2026-12-04 (`proposals-cost/PROPOSAL.md`, not committed): a player cost about
58 function calls a day. The presence ping (`POST /me/seen` every 25 s while an account's page is
visible) was 85% of a signed-in player's idle calls, sent whether or not anyone could see the
result. The database deleted nothing a live match left behind (its check-ins, its lineups picked
together, the link it began from, a match both of whose players were gone), and the 10-second
friend-status sweep's plan could read every check-in ever written, so its cost could grow with the
matches played rather than the players online. The functions' database connections closed after
20 s idle, under the 25 s ping, and each new one fetched Postgres's type list.

## Decision

### 1. Retention, in the database, every minute (PR 1)

`game.sweep_retention()` (migration `20261204120000_retention.sql`), run by pg_cron every minute
wherever the database runs (local, staging, production; no function call), deletes:

| What                                                          | When                                       | Why that age                                                                 |
| ------------------------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------- |
| A live match's check-ins (`game.presence`)                    | 10 minutes after it ends                   | read and written only while the match is open; the margin covers a late read |
| A start (lineups picked together) and the link accepted to it | a day after the agreement                  | a reload of a start's link a day later lands nowhere useful anyway           |
| A live link whose sender went quiet                           | a day after the sender was last heard from | its lobby closed 60 s after that                                             |
| A match both players are gone from, with all its parts        | at once (the next run)                     | the policy kept it only "for your opponent's history"; nobody's now          |

Each step deletes oldest first in a bounded batch (2,000 check-ins, 500 links, 500 starts, 200
matches with their rounds, picks, seeds and seen marks), skips any row another transaction holds
(`for update skip locked`) and gives up on a lock after 2 s (`lock_timeout`), so a run never
waits on a player and a row it skipped goes next minute. The batches are far above any day's
inflow (2.9M check-ins, 720k starts and 288k matches a day; 10,000 daily players make about 30k,
15k and far fewer), so a backlog drains and no cap is ever raised: production's first runs clear
everything since launch in minutes. A start's link is deleted with it, first: deleting the start
alone would set the link's `start_id` null and make it read as an open lobby again (and poke its
players). Every deletion is indexed: `starts_agreed`, `challenges_live_seen`, `series_orphaned`,
and the foreign keys a deleted match or link sets null (`challenges_series`,
`challenges_superseded_by`, `rematches_new_series`), each of which was a full scan per deleted row.

The ages live in `src/server/retention.ts`, pinned to `game.presence_keep()` and
`game.start_keep()` by `retention.db.test.ts`; `privacy.html` says each (`legal-pages.test.ts`).
By-turns challenges, finished matches a player still has, and everything else keep their old
rules.

### 2. A friend-status sweep that reads only what is live (PR 1)

The sweep (ADR 0099) reads accounts by `active_at` (as before), lobbies by their sender's last
sign of life (`challenges_live_seen`, a range: a lobby can only have stopped since the last run if
its sender was heard from since then less 60 s), check-ins only of open live series (a lateral
subquery kept whole, so the planner can't swap it for a scan of every check-in whatever the
statistics say) and open starts. With retention keeping check-ins to live matches and the last 10
minutes, its cost follows the players online. pg_cron's run log is trimmed every 10 minutes to 10
minutes (was hourly to an hour).

Measured locally with 80k check-ins, 38k starts and links and 2k orphaned matches (a month at
about 1,000 daily players), back to back on one database: the old sweep 1.2-1.9 ms a run when the
planner chose the open-series path and 12.3 ms (1,177 buffers, every check-in) when it chose the
scan, which is what the proposal measured (7 of 9.7 ms); the new one 1.2-1.4 ms at 80k rows, 4
buffers per open live match, and 0.95 ms once retention had drained the backlog (76 runs of
0.1-0.45 s, leaving 454 check-ins, 400 of them open matches').

### 3. Presence pings only while a friend is online (PR 2)

A visible account page pings (`POST /me/seen`, ADR 0099's addendum) only while the inbox's last
answer has a friend online, in a match or with them (`friendOnline`, `presence.ts`); unknown (no
answer yet, a new sign-in) counts as yes. With nobody online to see it, presence has no reader.
The hidden and closing aways are unchanged.

The catch: a page that stops pinging falls out of the 60 s online window, and `game.poke_friends`
poked only friends inside it, so a friend coming online would never reach it and each would see
the other offline. Coming online (`poke_friends_online`, migration
`20261204130000_reachable_friends.sql`) now pokes every friend heard from within the **reachable
window**, 330 s (`REACHABLE_MS`: the 300 s safety read below and a margin). That friend's read
marks them seen, which pokes back as their own coming online; each read shows the other online, and
both start pinging. Every other change (going offline, a lobby, a match) still pokes only friends
online: a page that doesn't ping already shows every friend offline. `game.poke_friends(player,
reach)` keeps the once-per-transaction rule across both reaches.

How long until a friend sees it is unchanged (ADR 0099's addendum table): coming online about 1-3
s (one more read each way when the other page was quiet), going offline as before, since a page
anyone watches still pings. Proved through the real page: `friend-presence.online.test.ts` adds a
page alone for over a minute sending no ping, then its friend opening the game and both reading
Online within 12 s (it fails with the old fan-out: Sam's row of Jo stays Offline).

### 4. The inbox's safety read: 300 s (PR 2)

`INBOX_SAFETY_MS` 120 s → 300 s while the poke socket is up: news comes by poke; the read only
catches a poke Realtime lost (a challenge banner up to 5 minutes late in that case) and keeps a
quiet page reachable. With the socket down, the inbox still reads every 30 s (or 2 s when
something is expected).

### 5. Database connections: 30 s idle, no type fetch (PR 3)

`src/server/db.ts`. A function instance holds one connection (`max: 1`). Two changes:

- **`idle_timeout` 20 s → 30 s** in deploys. 20 s was under the 25 s presence ping, so a lone
  pinging player's instance closed its connection between pings, and nearly every ping paid a new
  one (TCP, TLS and auth through the pooler). `netlify dev` keeps 1 s: each request runs in a fresh
  copy there, so nothing reuses a connection.
- **`fetch_types: false`.** postgres.js 4 looks the database's types up on a connection the first
  time a query carries a type it doesn't know. Every string goes as `unknown` (705, the one-trip
  path above), so in practice that was every new connection: a `pg_type` statement before the
  first query (26 of 76 API statements in five idle minutes, the proposal measured). The API uses
  only built-in types; their arrays parse without the lookup.

`db.db.test.ts` checks that a cold connection's first query (a string, a number and a `text[]`
back) is the only statement it sends, and that the idle time outlasts `PRESENCE_PING_MS`. Both
fail on the old settings. The round-trips test is unchanged and passes. The cost is a pooler
client held 10 s longer per quiet instance. Supavisor's transaction mode shares server
connections, so that is a client slot, not a Postgres backend.

### 6. The draft: pokes and one read at each deadline (PR 4)

A live draft (ADR 0095 phase 2) already pokes both players on every pick
(`poke_start_drafted`, `poke_start_changed`). The clock's random pick is settled on the first
read after its deadline, and that write pokes too. With the socket up, the start screen read on a
poke, just after the next deadline, or at its 10 s safety read, whichever came first. A pick is
12 s (the first 6.5 s longer), so a pick that ran its clock cost a safety read as well as the
deadline's.

In a draft the screen now reads only on a poke and just after each pick's deadline, with no safety
read (`pace.delay(…, Infinity)` while `drafted` and no series yet). A lost poke is caught at that
deadline read, at most 12.5 s (19 s for the first pick) away. The lineups picked in secret (an
older ruleset's start) keep their 10 s safety read, because their deadline is a minute away. With
the socket down, the draft still reads every second.

`poke-pace.test.ts` covers a wait with no safety read. In `live-draft.online.test.ts`, by poke,
the first read after the arriving reads comes after the old safety read's 10 s. On the old pacing
it came at 9.0 s and failed; it passes on the new.

### 7. Measured (ADR 0084's addendum of 2026-12-04)

The same local measurement before and after, back to back. A page with no friend online makes 3 calls
a minute before and none after. One with a friend online makes 2.75 before and 2.25 after. A live
draft's reads per player went from 22.5 to 18. In the proposal's model that is about 60 calls per
player-day before and 40 after. The proposal's 30 needed the heartbeat at 5 s, which is kept at 2 s
(below). `scripts/live-measure.ts` and `live-phones.ts` run again for today's game: a device past its
first series, the live draft and the local Realtime.

### Kept

- The live match's 2 s heartbeat (ADR 0053, 0084 decision 3): it writes the presence that decides
  "away" and the forfeit, and only a request can prove a player is there (ADR 0099 decision 8).
- The friend-status sweep every 10 s.
- Inactive deletion at 25 players a sweep (ADR 0068): it calls Auth once per player, so it stays
  in the 15-minute function; watch Supabase's user count for a backlog.

## Consequences

- Production needs nothing switched: the migration schedules the job, as ADR 0099's did.
- What a player sees is unchanged, except that a live challenge link opened a day after its lobby
  closed says "That challenge is gone" rather than that its sender stopped waiting.
