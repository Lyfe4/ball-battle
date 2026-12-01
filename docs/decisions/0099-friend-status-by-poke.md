# 0099: Friends' status by poke; polls only while the poke socket is down

- Status: Accepted (2026-12-01)
- Date: 2026-12-01
- Builds on: ADR 0079 (accounts, friends, the inbox), ADR 0082 (the Realtime poke), ADR 0084
  (the function-call budget), ADR 0092 (private poke topics, server-only sends), ADR 0095 (the
  live draft)
- Amends: ADR 0082 (a third event, `friends`; pokes sent by the database's own scheduler as well
  as by row triggers)

## Context

A friend coming online, going offline or starting a match showed in Friends, the who sheet and
the friend cards only on the inbox's next read: with pokes up, its 120 s safety read. Nothing
poked a status change. Going offline has no write at all (a phone closes or sleeps), and the
scheduled sweep (every 15 minutes, and only on published production deploys) can't tell anyone
in time; staging never runs it.

An audit of every client timer that makes a request (below) found two more polls standing in for
a poke, plus a pacing gap and a leak.

## Decision

1. **A status change pokes the player's friends with `friends`**, an empty broadcast like every
   poke, on their own private topics (ADR 0092). The status is one SQL rule,
   `game.in_a_match(player)` and the online window, which `friendStatuses` reads too, so what
   pokes and what is read can't drift. Its windows are SQL functions pinned to the TypeScript
   constants by `friend-status.db.test.ts`.
2. **Writes poke from row triggers** (`20261201120000_friend_status_pokes.sql`), only on a change:
   - online again: `active_at` moving past the online window (150 s) after the last mark;
   - a live lobby opened, or ended (accepted, cancelled, declined, made into lineups);
   - lineups agreed (a start made); a live series ended, or made already ended;
   - a player dropped from their live match heard from again (presence older than 36 s refreshed).

   The guards compare against the windows, so a heartbeat (the 30 s seen mark, the 2 s live
   presence) never pokes, and lineups made into an open series poke nobody (no change seen).

3. **What the clock alone changes is poked by `game.sweep_friend_status()`**, which pg_cron runs
   every 10 s inside the database: an account's online window ending, a lobby going stale or
   expiring, a live player no longer heard from, lineups' clock running out. Each run pokes for
   the moments in `(swept_to, now()]` once; a run that missed more than 5 minutes looks back only
   that far. It runs everywhere the database does (local, previews, staging, production), costs no
   function call, and keeps ADR 0082's rule that only the database sends. A client timer per
   friend was considered and not taken: every online friend's offline moment keeps moving while
   they stay on, so each would mean a read every 30-150 s per online friend, a poll by another
   name.
4. **A page closed on purpose says so.** On `pagehide`, an account's page sends
   `POST /api/v1/me/away` with `keepalive` (`leave-beacon.ts`), and Log out does the same on the
   server: `active_at` moves back to 10 s before the window ends (`LEAVE_GRACE_MS`). That pokes
   nobody; the sweep pokes 10-20 s later. A reload within the grace marks the player seen again,
   which is inside the window, so it pokes nobody either: friends never see offline-then-online.
   Moving the mark back also pokes the player's own topic with `inbox` (a row trigger): their
   other open pages, another tab or another device, read at once and so mark them seen again, and
   a player still on elsewhere never reads as gone. Log out moves the mark before it changes the
   topic, so the player's other devices hear it.
5. **Fan-out has three limits.** Only friends whose own page was heard from within the online
   window are poked (anyone else has no socket open and reads in full when they come back), the
   100 most recent at most, and each player at most once per transaction however many of their
   rows it writes (`game.friends_poked`, transaction-local).
6. **The page reads the inbox on `friends`**, as on `inbox`: one complete read, as the inbox
   convention says, which redraws the Friends list, the who sheet (its row hints and its main
   button), the friend cards and the badge in place. Pokes read at most once a second: the first
   at once, a burst after it once, a second after that read began (`INBOX_POKE_GAP_MS`).
7. **Every screen follows one pattern**: the server pokes on change; one catch-up read when the
   socket comes up or the page is seen again; polling only while the socket is down or pokes are
   off. Converted here:
   - the by-turns series screen waiting on the other side: 15 s polls with pokes up became the
     120 s safety read, or just after the turn's deadline; nothing while hidden, one read when
     seen;
   - home's "Back to your match": 10 s polls whatever the socket did became `match` pokes with a
     120 s safety read, or just after a shown lobby would stop; nothing while hidden, one read when
     seen; the socket let go when there is nothing to go back to (`home-ask.ts`);
   - the draft's pacing read now waits for the next pick's clock as well as the lineups' deadline
     (`nextDeadlineIn`), so a pick that runs out with pokes up is read at once, not by the 10 s
     safety read;
   - the sender's lobby made a new pace on every read, wanting the socket again each time: one
     pace now, released with the lobby.
8. **The heartbeats stay as they are.** The live match's 2 s read writes `game.presence`, which
   decides "away" and the 30 s forfeit; the lobby's 20 s read writes `creator_seen_at`; the inbox's
   120 s safety read keeps an idle account online. Realtime Presence or a client broadcast would
   let a page claim its own presence: a player could look present to dodge the leave rule, and
   private poke channels let clients receive only (ADR 0092). Each heartbeat is the server's own
   write on the player's own authenticated request, so it stays a request. ADR 0084 decision 3
   (keep 2 s) stands.
9. **Pokes off (the flag, or a build without `VITE_POKE`) changes nothing**: every screen polls as
   before; the sweep and triggers send nothing (`game.poke` checks the flag); the away write still
   shortens the online window.

## How long until a friend sees it

| Change                                    | Seen after (pokes up)                       |
| ----------------------------------------- | ------------------------------------------- |
| Comes online (opens the game)             | about 1-2 s (their first request, one read) |
| Starts a live lobby, a match, or ends one | about 1-2 s                                 |
| Closes the tab or logs out                | 10-20 s (the grace, then the next sweep)    |
| Phone sleeps or the network drops         | 150-160 s (the online window, the sweep)    |
| Reloads                                   | nothing changes                             |
| Pokes off                                 | as before: the next 30 s inbox read         |

## Cost (per daily player)

Assumed: 2 visits and 3 live matches a day, about 3 friends with the game open at any change, a
socket up. Transitions: 4 online/offline, about 2.5 per live match (sender: lobby, lineups, end;
the lobby's end and the lineups are one transaction), so about 12 a day.

- **Realtime messages**: ~12 x 3 = ~36 sent a day per player, each received once: ~70 counted,
  ~2,100 a month. Supabase Free's 2 million a month holds ~950 daily players on this alone.
- **Function calls**: each poke is one inbox read on the friend's side, so ~36 calls a day,
  received about as often as sent, plus ~2 away beacons. Against that: a by-turns screen waiting
  stopped 4 calls a minute (one waiting hour was 240 calls), home's "Back to your match" stopped
  6 a minute, and the lobby no longer keeps the socket after it. For a player who neither waits
  on turns nor sits on home with a match on, it is about +38 on Mix F's ~140 (ADR 0084).
- **Database**: a sweep every 10 s is four indexed range reads (accounts by `active_at`, a new
  partial index; open lobbies, presence and starts are small); one row's log per run, trimmed
  hourly.
- **Storms**: a player with 500 friends pokes at most 100 per change; a burst of changes reads
  once a second per page; a Realtime reconnect is one catch-up read per open page and no pokes
  (no `active_at` changes); a deploy closes no sockets; a database restart's first sweep looks
  back at most 5 minutes.

## The client's timers that make requests (before and after, pokes up)

| Screen                        | Before (requests a minute)                  | After                                               | Why it still polls                           |
| ----------------------------- | ------------------------------------------- | --------------------------------------------------- | -------------------------------------------- |
| Any screen, account signed in | inbox 0.5 (120 s), statuses up to 2 min old | inbox 0.5 + one read per friend change              | heartbeat: keeps the player online           |
| Home, a match to go back to   | `/me/match` 6 (10 s), even hidden           | 0.5 (120 s safety) + one per `match` poke; 0 hidden | safety read for a lost poke                  |
| By-turns series, their turn   | 4 (15 s), even hidden                       | 0.5 (120 s safety, or at the deadline); 0 hidden    | safety read; the deadline nobody pokes       |
| Sender's lobby                | 3 (20 s)                                    | 3 (unchanged; one pace, no leak)                    | heartbeat: `creator_seen_at`, 60 s window    |
| Lineups / draft               | 6 (10 s safety)                             | 6, and at each pick's clock                         | safety read; deadlines nobody pokes          |
| Live fight                    | 30 (2 s), 250 ms warm-up for the clock      | unchanged                                           | heartbeat: presence decides away and forfeit |
| End screen, rematch watch     | 6 (10 s safety)                             | unchanged                                           | safety read; offer deadlines nobody pokes    |
| Any, socket down or pokes off | as before                                   | as before                                           | the fallback                                 |

Left as they are, with a recommendation: the end screen and the lineups keep reading while the
page is hidden (they are short-lived and their deadlines matter; pausing them hidden with a read on
return is a small follow-up), and a rematch change sends both `match` and `inbox`, so both reads
run (one event would do; it needs the inbox to read on `match` where a rematch is open).

## Consequences

- Production needs nothing switched: the migration schedules the job, and it sends only while the
  `poke` flag is on. Turning pokes off stops `friends` pokes with the rest.
- Tests: `friend-status.db.test.ts` (each change pokes each open friend once; a heartbeat, a
  reload within the grace and a second sweep poke nobody; the sweep after the grace; one per
  transaction; flag off; a draft past its first deadline still in a match); unit tests for the
  inbox's rate limit, the leave beacon, the by-turns and home pacing and the draft's next
  deadline; `friend-status.online.test.ts`, two phones through a friend coming online, starting a
  match and closing the tab, the who sheet open.
- `poke.db.test.ts` and `one-challenge.db.test.ts` count `inbox` and `match` pokes only; `friends`
  pokes are this ADR's test's.
