# 0099: Friends' status by poke; polls only while the poke socket is down

- Status: Accepted (2026-12-01); amended by its addendum of 2026-12-02 (presence by ping); amended by ADR
  0103 (pings only while a friend is online, coming online pokes friends heard from within 330 s,
  the inbox's safety read 300 s)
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

## Addendum (2026-12-02): presence by ping; the away is best effort

### What went wrong

Tested on staging with two windows, a friend closing their window stayed Online for over two
minutes, and a refresh didn't help. The staging function logs of that test show why: the closing
window **sent no `POST /me/away` at all** (its last request was at 19:39:17 UTC; the watcher's
refreshes at 19:39:36, 19:39:39 and 19:41:30 read the friend online until the 150 s window ran out
at 19:41:40). Every away that did arrive was accepted (204): the request itself, its Origin check
and its cookie were fine. Measured in Playwright's Chromium, Firefox and WebKit against a page
that sends a kept-alive `fetch` (and, to compare, `sendBeacon`) on `pagehide`:

| Closing          | Chromium         | Firefox                          | WebKit           |
| ---------------- | ---------------- | -------------------------------- | ---------------- |
| a tab            | arrives          | arrives                          | **nothing sent** |
| a page navigated | arrives          | arrives                          | arrives          |
| a whole window   | **nothing sent** | arrives (a beacon has no cookie) | arrives          |

A private window is its own browser context: closing it is the "whole window" row, so in Chrome
the away never leaves; Safari loses it on every tab close; a phone rarely closes anything. A
`sendBeacon` would have been worse: under the site's `Referrer-Policy: no-referrer` a beacon (a
no-cors request) carries `Origin: null`, which the CSRF check refuses (403, measured), while a
same-origin `fetch` is CORS mode and always carries its Origin. So the away stays a kept-alive
`fetch` and is treated as what it is, a bonus: **what makes a page that stopped talking read as
offline is now a short online window kept up by pings.** One more defect was found on the way: the
away authenticated through `sessionOf`, which marks the player seen first, so an away landing after
another (a page's hidden and closing requests arrive in either order) moved the mark forward again.
It is now one statement that only ever moves the mark back (`awayOf`).

### Decision

1. **A visible account page is heard from at least every 25 s** (`PRESENCE_PING_MS`,
   `src/app/presence.ts`). Every answered request of its own counts, since every route but
   sign-in's marks the player seen; an answer counts once it is past the write gap (23 s), so the
   page knows the server wrote it. Only when nothing counted does it send `POST /api/v1/me/seen`:
   `sessionOf` and nothing else, one statement. A live match (a read every 2 s) never pings.
2. **Online is 60 s** (`ONLINE_MS`, `game.online_window()`, migration
   `20261202120000_friend_presence.sql`): two pings in a row lost. One lost ping is tried again 25 s
   after it went out, so the mark is at most ~50 s old: never offline. The sweep, the fan-out and
   the back-online trigger read the same function and follow.
3. **The server writes the seen mark at most every 20 s** (`SEEN_WRITE_MS`, was 30 s): a burst of
   reads writes once, and a page shown again after its hidden away (which leaves the mark 20 s old)
   always writes at once.
4. **Hidden is a signal.** On `visibilitychange` to hidden the page sends `POST /me/away?why=hidden`
   once and runs no timer: the mark moves back so the player is offline 40 s later
   (`HIDDEN_GRACE_MS`) unless the page shows again. A quick switch away and back never shows. Shown
   again, the inbox's catch-up read (which it already made) marks the player seen at once; a ping
   follows only if that read didn't get through within 3 s. The player's other visible pages ping
   well within the 40 s, so a hidden away pokes nobody (the self-poke trigger now fires only for a
   move back past the 30 s line, that is a close).
5. **Closing still says so** (`POST /me/away`, 10 s grace); a page back from the back-forward cache
   counts as shown again. Reloads never flap: the new page's first read lands inside the grace, and
   an away that lands after it is undone by the self-poke's read, as before.

Considered and not taken: Realtime Presence or a socket's close to mark a player gone (decision 8
stands: presence a page claims for itself, and the database never hears of a socket closing);
`sendBeacon` (refused under `no-referrer`, above); a per-player window so pages still on the old
bundle keep 150 s (four SQL places for a transition that ends when they reload).

### How long until a friend sees it

| Change                                | Seen after (pokes up)                              |
| ------------------------------------- | -------------------------------------------------- |
| Closes the tab (the away arrives)     | 10-20 s (the grace, then the next sweep)           |
| Closes a window, or Safari a tab      | 35-70 s (the last ping, the window, the sweep)     |
| Switches away (hidden)                | 40-50 s; back within 40 s, nothing shows           |
| Phone locked or asleep                | 40-50 s if it said hidden, else as a closed window |
| Loses one ping, or the network blinks | nothing shows                                      |
| Reloads, again and again              | nothing shows                                      |
| Comes back (shown, or opens the game) | about 1-2 s                                        |

### Cost

Per visible minute, per player:

| Screen                       | Calls before | Calls after       | Seen-mark writes before | after |
| ---------------------------- | ------------ | ----------------- | ----------------------- | ----- |
| Idle (home, Friends, vs Bot) | 0.5          | ~2.9 (0.5 + 2.4)  | 0.5                     | 2.4   |
| Live match (2 s reads)       | 30           | 30 (no pings)     | 2                       | 3     |
| Lobby (20 s reads)           | 3            | ~3.5              | 2                       | 3     |
| Hidden                       | 0            | 0 (one away once) | 0                       | 0     |

Per player-day, ADR 0084's Mix F (30 min signed in: two live Best of 3 ≈ 12 min, a 2-minute lobby,
≈ 16 min elsewhere and visible) plus 6 switches away a day: about **+36 pings and +6 hidden aways**,
so **~140 → ~182 calls** (+30%); seen-mark writes ~36 → ~80 (single-row updates); Realtime about
**70 → ~106 messages** (3 more offline-and-back changes a day, each sent to ~3 open friends and
received once; pings and hidden aways poke nobody).

| Daily players        | Calls a month before → after | Netlify                                                                                | Realtime a month (2M free, 5M on Pro)    |
| -------------------- | ---------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------- |
| Legacy free plan cap | 125k                         | holds ~29 → **~22** Mix F daily players                                                | —                                        |
| 200                  | 0.84M → 1.09M                | Pro `syd` (~0.0004 credits a call, 180 for deploys): ~520 → ~620 of 3,000 credits, $20 | 0.42M → 0.64M, Free                      |
| 1,000                | 4.2M → 5.5M                  | ~1,860 → ~2,360 of 3,000, $20 (just under ADR 0084's 2,400 trigger)                    | 2.1M → 3.2M: **Supabase Pro** either way |
| 10,000               | 42M → 55M                    | ~17,000 → ~22,000 credits: about $113 → $147 a month (extra credits ~$10 per 1,500)    | 21M → 32M: about $40 → $67 over Pro's 5M |

Database: at 10,000 daily players the seen mark is ~800k single-row updates a day (~9 a second on
average), each also touching the partial index `profiles_active`: small for Postgres, but the first
place to look if write volume ever matters.

If it gets expensive, in order:

1. **Ping only while a friend is online.** With nobody watching, presence has no reader; a friend
   coming online already pokes the player (`friends`), whose read marks them seen before that
   friend reads. Most of the +36 pings go to players with no friend on.
2. **Inbox safety read 120 s → 300 s** (`docs/hosting-cost-proposal.md`, section 4.5): it no longer
   keeps anyone online, so only a lost poke waits longer; about -0.3 calls an idle minute.
3. **A dedicated cheaper presence path**: `POST /me/seen` on a Cloudflare Worker or an edge
   function (no Pacific wait billed), or a security-definer `game.ping()` called through PostgREST,
   so pings cost no Netlify function call. Each needs the session check moved with it.

### Deploying

Pages loaded before the deploy keep their old bundle until reloaded (the update notice offers it):
idle and visible, they read only every 120 s, so with the 60 s window their player flips Offline
and Online every couple of minutes to friends, each flip a poke. It ends as pages reload; publish
when few are open. The migration only replaces two functions' bodies and a trigger (expand only).

### Tests

- `friend-presence.db.test.ts`: the 60 s window; the 20 s write gap; pings poke nobody and coming
  back pokes friends once; a hidden page online for its grace, then offline by the sweep, then
  back; shown again within the grace writes at once and pokes nobody; an away never moves the mark
  forward; repeated reloads never offline, even to the sweep; an unknown reason refused.
- `presence.test.ts`: the windows fit (one lost ping never offline, two about a minute); pings
  every 25 s with nothing else; none in a live match; a model of the server's mark through one lost
  ping at every request cadence; nothing while hidden, one hidden away, the catch-up; closing and
  signed out; sign-in's answers don't count; the away request's shape. `api.test.ts`: answers
  heard. `presence.browser.test.ts`: the away is a kept-alive CORS-mode POST in all three engines.
- `friend-presence.online.test.ts` (Chromium; WebKit can't keep the `__Host-` cookie over local
  http): a tab closed is Offline within ~20 s; hidden past 40 s Offline, shown Online within
  seconds; one ping lost never Offline; five reloads never Offline.
