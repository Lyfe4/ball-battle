# 0089: A Profile that stays short, and one vs Friend path

- Status: Accepted (2026-11-27), the owner's choice of A1 and B1 from the Profile and vs Friend
  mockups (kept locally); built in one stack (#238 to the top PR), 2026-11-27
- Date: 2026-11-27
- Amends: ADR 0088 (Profile's record: the card opens "Your stats", three matches then All matches;
  each match says how a forfeit ended), ADR 0081 addendum (Play against a friend, signed in, asks
  who before it sends a link)
- Builds on: ADR 0055 (the Play box), ADR 0080 (lineups together), ADR 0084 (one read per answer;
  its addendum of this date has All matches' cost), ADR 0085 (by turns), ADR 0086 (the sheet, the
  Friends tab's rows), ADR 0087 (the frame, loading states)

## Context

Profile listed every recent match (20) between who you are and your account, so Log out and Delete
account sat about 1,900 px down a phone. And there were two ways to play a friend: the Play box's
vs Friend sent a link to anyone, while challenging a friend by name lived on the Friends tab.
The mockups offered A1 (the record card opens a stats sheet, three matches, All matches as its own
screen) or A2 (stats folded into the card), and B1 (Play asks who in a sheet) or B2 (who inside
What to play). The owner chose A1 and B1 as recommended, approved the server changes Profile needs,
and set the forfeit words: "You left", "They left", "Your time ran out", "Their time ran out".

## Decision

### A1: Profile

1. **Order:** who you are; the record card (wins, played, favourite ball), a button that opens
   **"Your stats"** (the shared sheet, one ×): win rate, live and by turns, Best of 3 and Best of 5
   (won and lost each, "None yet" for none), best streak, most played ball and how often; then
   **Last matches**; then **Account** (Change username, Log out) and Delete account apart.
2. **Rows:** the opponent's disc, "Won" as a filled tag or "Lost" as an outlined one (a word, never
   colour alone), the score or the forfeit words, the date ("Today", "Yesterday", "24 Nov") and Live
   or By turns. A row opens the series' own screen, as before.
3. **Three on a phone, eight on a desktop.** The record already holds 20, so the desktop's main
   column shows up to eight, two side by side, at no cost; a phone shows three (CSS, one list).
   "All matches ›" shows only when there are more than the rows shown.
4. **All matches** is its own screen (`?view=matches`, Profile's browse kind, Back to Profile even
   from a cold link). Its first page is the record Profile read this visit (no second read; a cold
   link reads `/me/record`); later pages load as the list's end nears (an `IntersectionObserver`
   600 px ahead), with a sized loading row after 150 ms, "That's all 54." at the end, and the one
   failure card with Try again in the loading row's place, the rows kept. A guest's link goes to
   Profile.
5. **Desktop:** the matches fill the main column; who you are, the record, the account and the
   danger zone sit in the aside, so nothing important is below the fold. With no matches the
   record's empty card takes the main column (it is not drawn twice, as the mockup had it). The
   card spans the frame like every screen, so its header row stays on the tabs' pixels
   (`frame-account-flow.ts`).

### The server (no migration)

6. Each match carries `ending` from `game.series.end_reason`, said from the reader's side:
   `left`, `disconnected` or none (the deletion trigger forfeits to the survivor) is
   **You left / They left**; `timeout` (a turn by turns) and `start_missed` (a lineup never opened)
   is **Your time ran out / Their time ran out**; a forfeit both sides missed is the reader's own
   time. Null when played out.
7. `stats` is computed in the record's one statement from the same counted series: four tallies,
   the best streak (gaps and islands over `finished_at`) and the favourite ball's count.
8. **Paging:** the record carries `next`, a keyset cursor (`finished_at` to the microsecond and the
   id); `GET /api/v1/me/matches?after=` returns the next 20 and its own `next`. One statement and
   one counted read per page, from the record's own function (one cold start). A cursor names only
   a place in time, so another player's cursor reads only their own series from there.

### B1: one vs Friend path

9. **Signed in**, Play against a friend goes **straight to the friend last picked** while that can
   work (still a friend; online for a live match; by turns where the build plays by turns), else it
   opens **"Who do you want to play?"**: friends online first with Challenge (live, the box's
   rules), the rest with Play by turns (three, then "Show all N friends"), then "Anyone, with a link
   ›"; with no friends, sending a link is the main button and "Add a friend ›" goes to Friends. The
   rows are the Friends tab's (`personRow`), the whole row making its button's pick. Who is online
   is the inbox's list: the sheet makes no read of its own, and holds the rows' place until the
   inbox answers.
10. **The box remembers the pick** per device ("vs Robin · Live · Best of 3 · Reveal", their
    initial on the box's disc), stored with the account's username so another account on the device
    never sees it; Log out clears it with every `ballbattle.*` key. What to play adds "Choose who to
    play ›" under Against a friend, which opens the sheet.
11. **A challenge from the sheet goes straight to the friend's lobby** (no rules step: the box holds
    the rules), a step on from Play, as a link's lobby is. By turns opens its lineup, as from the
    friend sheet.
12. **The link's lobby offers "Or challenge a friend"**: up to three friends online with Challenge.
    There is one live lobby per player (`in_a_match`), so Challenge there **stops the link and sends
    the friend a challenge on its rules**, their lobby in the link's place; if the link was accepted
    meanwhile, that match opens instead. No friend online: nothing is added.
13. **A guest** goes straight to the link, as before, and its lobby says once "Sign in › to
    challenge friends in the game." **An online build without accounts** (production's shape) is
    unchanged: no sheet, no line, and none of this code in its bundle (`check-bundle.ts` now also
    marks `me/matches` as accounts code).

## Consequences

- Log out lands within one short scroll on a phone: at 390 x 664 with a long history it sits at
  698-746 px, the tab bar at 600 px, so about 150 px of scroll (Delete account at 795-843).
  Profile's page is 967 px; it was 2,040.
- Profile still costs one call per visit; All matches costs one per page a player scrolls to.
- The Friends tab's Challenge keeps its setup step (it chooses rules there); Play's sheet doesn't.
  The friend lobby's "Challenge someone else" still opens the vs Friend setup.
- Profile's rows say "By turns", which `check-bundle.ts`'s turns mark would flag in a build with
  accounts but without play by turns. No such build exists today; when accounts reach production
  (where turns stay off), that text needs `TURNS_BUILD` first.

## Addendum (2026-11-27): one vs Friend path, one challenge at a time, screens that agree

The owner's staging walk after B1 found that choosing someone in "Who do you want to play?" sent
the challenge at once (about a second frozen, nothing said); five ways in that disagreed (What to
play's "Choose who to play", the sheet, Play going straight to a remembered friend, the Friends
tab's Challenge with its own setup, the link lobby's "Or challenge a friend"); several challenges
to the same friend; one player left on "Back to your lobby" while the other had said no; and a
friend request that showed only after a few screen changes. The owner set the rules below. This
replaces decisions 9 to 12, and the Consequences' bullets on the Friends tab's setup step and the
lobby's "Challenge someone else".

### The one path

1. **What to play sets rules only**: Against (Bot / Friend), Length, Format and, against a friend,
   **How**: Live or By turns (By turns only where `TURNS_BUILD`). Never people. The box says
   "vs Friend · Live · Best of 3 · Reveal"; it never names a friend.
2. **Play against a friend, signed in, opens "Who do you want to play?"** on the box's rules (the
   rules line at its top): friends online first, the friend last picked first in each group, then
   "Send a link instead". **A tap only selects a row** (a chosen option, `choice.css`). One button
   at the bottom says what it sends: "Challenge Robin", "Play Jo by turns", "Send a link"; with
   nothing picked it says "Choose who to play" and does nothing. **Nothing is sent before that
   tap.** The button is busy on itself (`busyOnClick`) until the next screen can show; a failure is
   said above it in the game's words (`CHALLENGE_REFUSALS`), the pick kept, and the same request id
   is reused for the same pick (a retry after a lost answer gets the same challenge). Live needs
   the friend online; a friend not online is played by turns where the build has it ("Not online
   · by turns instead"), else listed but not pickable. Play never goes straight to anyone. With no
   friends the link is picked and "Add a friend ›" goes to Friends.
3. **A guest, or a build without accounts**: Play sends the link at once, as before (the 16+
   question first on a device without a guest).
4. **One waiting screen**, for a friend or a link: "Challenge sent", the waiting card ("Waiting for
   Robin" with their disc, or "Waiting for anyone with the link" with the bouncing ball), the
   rules, what comes next, "Away from this screen for a minute, it stops.", Cancel challenge. A link
   leads with Share and shows the link; a friend's folds it under "Also send a link". No other
   friends are offered on it (the link lobby's "Or challenge a friend" is gone); a guest's says
   once "Sign in › to challenge friends in the game."
5. **Every other way in enters the same sheet**: a friend's Challenge on the Friends tab (their
   row's inline Challenge and their sheet's one Challenge; "Play by turns" in the friend sheet is
   gone, the box's How decides) opens it with that friend picked; the Friends tab's link card with
   the link picked (a guest: the link at once); Ranks' "Play a friend now" and the cards'
   "Challenge a friend" / "Challenge someone else" open it (over Play, or over the card). The vs
   Friend setup screen is gone (`friend-setup.ts`); an old `?view=send` link lands on Play with its
   rules, and the sheet signed in, nothing sent. The send screen remains only as the place for the
   16+ question, a guest's failure, and the lineup by turns.
6. **A waiting challenge ends only when asked to, or when nobody watches it** (the owner's change
   of the same day). **Cancel challenge** ends it. **Back** on the waiting screen asks first,
   "Cancel your challenge to Robin?" (the shared sheet's confirm step, `waiting-back.ts`; Keep
   waiting the safe default, focused, and Escape, the × or a tap outside keep it); Cancel challenge
   there ends it and goes home. **Anything else keeps it**: a tab (beside and on a desktop, the
   rail), another screen, the app hidden, the phone locked, and the browser's or phone's own Back
   (it can't be asked before without trapping history, which ADR 0025's one rule doesn't do).
   While it is kept, home's "Back to your lobby" leads back to it, asked again at its `stopsInMs`
   so it never outlives it. The server's staleness ends it: its waiting screen unwatched for
   `LOBBY_SEEN_MS` (60 s; the screen asks every 20 s with the socket up, every 2 s without). Then
   both are told: the friend's page reads at the `stopsInMs` it was given (the challenge leaves Waiting for you and the badge; "Sam stopped waiting" if its banner is still up),
   and the sender's home loses "Back to your lobby" at its own `stopsInMs`, and its link and
   waiting screen read "This challenge stopped" when seen again.

### One outgoing challenge per player (server)

7. **Sending a challenge calls off the sender's older ones still waiting**, live or by turns, to a
   friend or a link, in the same transaction (`supersedeOutgoing`; `game.challenges.superseded_by`
   names the new one, migration `20261127120000_one_outgoing_challenge.sql`). Their `cancelled_at`
   pokes the old friend (`poke_challenge_changed`), whose banner or row goes at once. Both players'
   advisory locks are taken in one order, so two sends at once (a double tap on two phones) leave
   one. Still refused (`in_a_match`) while the sender is in a live match or picking lineups.
8. **Crossed**: a live challenge sent to a friend whose own lobby waits for the sender is an
   accept of theirs (their rules, made first): both go to the lineups (`ChallengeLink.startId`).
9. **Accepting a live challenge stops the acceptor's own lobby** (to anyone), poking its friend.
10. **A live No thanks ends the challenge** (`cancelled_at` with `invitee_declined_at`), and so
    does a block (read by the sender as a No thanks, as before). The sender's screen says "Robin
    said no thanks" with Challenge someone else and Home; nothing waits.
11. **The inbox's live invites and home's lobby carry `stopsInMs`**: how long, from that answer,
    until the lobby stops unless its page is heard from. A duration, never a time, so the phone's
    clock never matters. The recipient's page reads again then (the banner never outlives the
    lobby); home asks again then.

### The states, sender × recipient

Each row is what both screens show once it happens, how it reaches the other phone, and where it
is tested. "Poke" is the Realtime poke (ADR 0082), read within about a second; with the socket
blocked the same read comes on the page's own timer (the waiting screen every 2 s, the inbox every
2 s while a lobby waits or a rematch window is open, else 30 s).

| State                                                                                                   | Sender sees                                                                                    | Recipient sees                                                                                                   | How it gets there                                                               | Tests                                                                                              |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| pending                                                                                                 | Waiting for Robin (waiting card, rules, Cancel challenge)                                      | The incoming banner on any screen but a fight (its row lit on Friends), Accept and No thanks                     | The insert pokes the recipient's inbox                                          | `one-challenge.db`, `friend-states.online`, `friend-challenge.online`                              |
| accepted                                                                                                | The lineups (`?start=`)                                                                        | The lineups                                                                                                      | `start_id` pokes the sender's waiting screen and the recipient's inbox          | `lineups-together.online`, `friend-challenge.online`                                               |
| accepted on another device                                                                              | The lineups                                                                                    | That device's banner goes, with no "stopped waiting"                                                             | The same poke; the sender reads as in a match                                   | `inbox-watch.browser`                                                                              |
| declined                                                                                                | "Robin said no thanks": Challenge someone else, Home; no way back to a lobby                   | Banner gone                                                                                                      | No thanks sets `invitee_declined_at` and `cancelled_at`, poking both            | `one-challenge.db`, `friend-states.online`                                                         |
| kept (a tab, another screen, the app hidden, the system Back)                                           | Home's "Back to your lobby" leads back while it is alive                                       | The banner stays: it is still a challenge                                                                        | Nothing changes on the server until it goes stale                               | `friend-states.online` (a tab switch keeps it), `friend-path.safari.browser`                       |
| cancelled (Cancel challenge, or Back and then Cancel challenge)                                         | Home; the old link reads "This challenge stopped"                                              | "Sam stopped waiting" with OK, or the row goes on Friends                                                        | `cancelled_at` pokes the recipient                                              | `friend-states.online` (Back asks, then cancels), `friend-path.safari.browser`, `inbox.db`         |
| superseded                                                                                              | The new waiting screen; the old link reads "You sent a new challenge"                          | Old recipient: the banner goes at once (Sam reads as in a match, his new lobby waiting); the new one: its banner | `cancelled_at` with `superseded_by` pokes the old recipient; the insert the new | `one-challenge.db`, `friend-states.online`                                                         |
| stale (its waiting screen unwatched for 60 s: a locked or lost phone, a closed tab, or away too long)   | Home loses "Back to your lobby" at its `stopsInMs`; back on its link: "This challenge stopped" | The challenge goes from Waiting for you and the badge ("Sam stopped waiting" if its banner is still up)          | No poke (the clock decides): each page reads at the `stopsInMs` it was given    | `friend-states.online` (the phone gone past the stale time), `one-challenge.db`, `inbox-poll.test` |
| expired (by turns, 7 days)                                                                              | Its card: "This challenge has expired"                                                         | The row goes at the next read                                                                                    | The clock, then the next read                                                   | `turns-inbox.db`                                                                                   |
| blocked                                                                                                 | "Robin said no thanks" (a block reads as a decline)                                            | Banner gone; nothing new arrives                                                                                 | `callOffChallenges` sets declined and cancelled, poking both                    | `blocks.db`, `one-challenge.db`                                                                    |
| crossed (the friend challenges back, from Play's sheet where the sender shows "Waiting for you · live") | The lineups at once                                                                            | The lineups at once                                                                                              | The second send accepts the first: `start_id` pokes the first sender            | `one-challenge.db`, `crossed-challenges.db`, `friend-states.online`                                |

### The setup phase: one game at a time (2026-11-27, the two-phone test)

The owner's two-phone test found that while both players picked lineups after an Accept (a live
start, ADR 0080), either could reach Play another way (typing the URL on a phone, the rail on a
PC) and for about a second Play showed "Play", pressable, instead of "Back to your lineup".
Through it they sent new challenges, to other friends and to the same friend, and the server took
them; and "Who do you want to play?" offered the friend they were picking with "In a match · by
turns instead".

**The cause.** Two things. The server checked `in_a_match` only for a **live** send or accept: a
send **by turns** (what the sheet offered for a friend "in a match") and an accept by turns skipped
it. And home showed Play by default and hid it only once `/me/match` answered, so every way into
Play (a URL, the rail, the tab bar, Back, a reload) showed a pressable Play for that round trip.

**The rules.**

1. **The server is the guard.** While a player is in a live start or a live match, every challenge
   they send and every other challenge they accept is refused, live or by turns, with
   `in_a_match`, whatever their page shows (`src/server/one-game.ts`). Their own lobby doesn't
   count: a send calls it off, as before.
2. **One thing per pair**, in either direction: a friend's challenge still waiting is answered,
   not crossed with a second one (`their_challenge_waiting`; a live send to their live lobby is
   still the crossed accept), and a series by turns between the two is finished before another by
   turns (`playing_together`). A live match beside a game by turns is fine: one lasts minutes, the
   other days (the owner's choice, "live only").
3. **Play never offers what it can't vouch for.** On each arrival Play waits for `/me/match` (in
   its place, inert, a skeleton after 150 ms) unless this page already knows the player is in
   something: a lineup, match or lobby one of its screens showed, or what `/me/match` said, kept
   for the visit in memory (`live-memory.ts`). A known match shows its way back at once, then is
   confirmed. With no answer (offline), Play shows: vs Bot works offline, and rule 1 refuses a
   second match. The way back sits in Play's own grid cell, so the place keeps its height
   whichever shows (the slowed walk measured a 0.062 shift at 390 x 664 when it didn't).
4. **No new challenge offered while in a game.** "Who do you want to play?" and the Friends tab's
   link card show one line, "You're in a game with Jo", and Back to it (asked of `/me/match` when
   tapped, so never stale). Friends' rows lose their inline Challenge; a friend's sheet says why.
   A friend in a game with you reads **"In a game with you"** (the inbox's new status `with_you`),
   with Back to it in their sheet. A friend busy with someone else keeps the by-turns fallback as
   it was.

**The rows** (added to the table above):

| State                                                        | Sender sees                                                                                                | Recipient sees                            | How it gets there                                                                   | Tests                                                                        |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| setup (both picking lineups after an Accept)                 | The lineups; Play by any route shows "Back to your lineup" from its first frame, never a Play to press     | The lineups                               | The start (`?start=`); home reads `/me/match`, or what this page showed             | `one-game.online`, `home-play-state.test`, `slow-walk` (Home during a start) |
| setup, a new challenge tried (to the same friend or another) | Refused in the game's words ("You're in a match already"); the who sheet and Friends offer only Back to it | Nothing changes: the lineups as they were | `in_a_match` from the server, live or by turns, whatever the page showed            | `busy-sends.db`, `one-game.online`, `who-sheet.browser`                      |
| setup, another friend's challenge accepted                   | Refused (`in_a_match`); the lineups go on                                                                  | That friend's challenge still waits       | The accept's own check, live or by turns                                            | `busy-sends.db`                                                              |
| a friend in a game with you                                  | Friends and the who sheet: "In a game with you", Back to it                                                | The same of you                           | The inbox's `with_you` status (a live series or start of the two)                   | `friends-text.test`, `one-game.online`                                       |
| their challenge waits, you send them another                 | Refused (`their_challenge_waiting`): answer theirs                                                         | Their challenge as it was                 | The send's pair check (a live send to their live lobby is still the crossed accept) | `busy-sends.db`                                                              |
| a game by turns together, another by turns sent or accepted  | Refused (`playing_together`); a live challenge between them still works                                    | Unchanged                                 | The pair check on send and on accept                                                | `busy-sends.db`                                                              |

### Why a friend request needed several screen changes

Two causes, both on the page; the server pokes every friendship write (`poke_friendship_*`).

1. **The inbox poll stopped keeping time when there was nothing to watch** (`inbox-poll.ts`: no
   next read after an answer with no friends, requests, invites or games). A new player, the one
   who gets a first friend request, read the inbox once at load and never again; a poke lost, or a
   socket down (blocked, a flaky network, Realtime's join racing the insert), left the request
   unseen until something restarted the poll: a sign-in, or Profile then a tab (`askWho` asks
   `/me` again and starts the poll). Now a signed-in page always keeps time: the safety read every
   120 s with the socket up, 30 s with it down.
2. **The Friends tab drew requests from `/friends` and never read it again on an inbox answer**: the
   inbox says only how many requests wait, so a new one showed in the badge but not in Waiting for
   you until Friends was opened again. Now Friends reads `/friends` again when the inbox's request
   count, or its set of friends, differs from what it drew (only while it shows; one call per
   change, never on a timer).

### Cost (ADR 0084)

- The inbox's safety read now runs for an account with nothing to watch too: at most one call per
  120 s while a page is visible with the socket up (30 s down), where there was none. An idle
  account's visible hour costs 30 calls with the socket up; a player with friends already paid it,
  inside the estimate of 140 calls a player-day.
- Friends reads `/friends` once more per request that arrives while it shows.
- A recipient reads its inbox once at each live invite's `stopsInMs` (about once a minute while a
  banner waits).
- Back, once confirmed, is one cancel call, as Cancel challenge is; Keep waiting costs nothing.

## Addendum (2026-11-28): one live invitation per pair, and endings that arrive on time

The owner's two-phone test on staging (friends caityj and Calvin) found two gaps.

1. **Two live things between one pair.** After a live match, caityj offered a rematch (30 s).
   Calvin went home by typing the URL, pressed Play, picked caityj and sent a live challenge. The
   server took it: the pair rule (`checkBetween`) looked only at challenges, never at a rematch
   offer, so the pair had her offer to him and his challenge to her, and her offer's banner sat on
   his "Waiting for caityj".
2. **An ignored challenge never ended.** caityj let both run out. Her rematch offer ended on time
   (the end screen reads at its deadline), but a live challenge to a friend had no answer window
   at all: it waited for as long as the sender's lobby kept asking. Nothing ran out, so nothing was
   written, no poke went, and his waiting screen stayed on "Waiting for caityj".

### Decided: both want to play

A rematch offer is a live invitation like a live challenge to a friend. Between two players there
is at most one, and each player has at most one out:

- **A live challenge sent to the friend whose rematch offer waits for you is your yes to it**, on
  the rematch's rules (the match before's format and length, whatever Play's box said). Both go
  straight to the lineups, and the lineup line says "Rematch, same rules · …", so the rules never
  surprise anyone. No link is made (`ChallengeLink.rematchOf`, an empty `token`). This is the
  crossed-challenge rule (item 8 above) applied to rematches: the first invitation's rules win.
  Chosen over showing the offer with Accept in place of sending because the sender has already
  said they want to play this friend: a second tap to say it again is a step, not a safeguard.
- **A send takes back your own rematch offer**, as it calls off your older challenges
  (`withdrawRematchAsks`: `declined_by` is the asker, which pokes both).
- **A rematch asked while their live challenge waits for you is refused**
  (`their_challenge_waiting`): the challenge's banner is already on the end screen, with Accept.
- **A yes to a rematch stops your own live challenge still waiting** (to anyone), as an Accept
  does, instead of refusing the yes with `in_a_match`.
- **Every rematch move takes both players' advisory locks first, in id order, then the series
  row**, the order a challenge send or accept takes. A send and a rematch move at the same moment,
  on any hosts, are decided one after the other, and the second sees the first. Tested on two
  connections at once (`pair-invite.db.test.ts`).

### Decided: a live challenge to a friend lasts a minute

- **`INVITE_ANSWER_MS` = 60 s**, stored as the challenge's `expires_at` (no migration). Every query
  that treats a lobby as alive also requires `expires_at > now()`. A link to anyone keeps no answer
  window: it waits while its sender does.
- **The sender's waiting screen sets a timer to the end it was told** (`ChallengeInfo.endsInMs`, a
  duration, so the phone's clock never matters), reads just after it, and shows **"caityj didn't
  answer"** with **Send again** (the one vs Friend path with that friend picked, on the rules last
  sent them) and **Home** (`unanswered`, `inviteeFriend`). The recipient's banner goes at its
  `stopsInMs`, now the earlier of the lobby going stale and the answer window.
- **No banner of the same person sits on a waiting screen** (`waitingFor`, for the rematch banner
  and the challenge banner): the server rules leave nothing to show there; the guard keeps it so.

### Every time-based ending, and how it reaches the screens

Nothing writes a row when a clock runs out, so nothing pokes; each screen reads at the end it
already knows, and whatever the server then settles on that read pokes both players.

| Ending                                        | How each screen learns                                                                   |
| --------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Live challenge to a friend unanswered (new)   | Sender: a timer to `endsInMs`. Recipient: the inbox reads at `stopsInMs`                 |
| Lobby gone stale (the sender away 60 s)       | Recipient: `stopsInMs` (as before); home's way back: its own `stopsInMs`                 |
| Rematch offer unanswered (30 s)               | The end screen and the away watch read at the deadline (as before; now a two-phone flow) |
| Lineups picked together run out               | The lineup screen reads at its deadline; that read settles the start, which pokes both   |
| Live start window, pick deadlines, away grace | The match screen reads at its deadlines; that read settles, and the write pokes both     |
| A turn by turns runs out (a day)              | The inbox reads at the soonest deadline; that read writes the forfeit, poking both       |
| The 15-minute sweep                           | It writes rows (starts, live series, forfeits), whose triggers poke both players         |

Declines, cancels and blocks write rows and poke both, as before. No other gap was found. Left as it
is: a challenge **by turns** expires after 7 days by the clock alone (its card says so at the next
read; nobody waits on it), and a sweep is never what tells a watching player: their screen reads
first.

**The rows** (added to the state table):

| State                                                | Sender sees                                      | Recipient sees                        | How it gets there                                             | Tests                                  |
| ---------------------------------------------------- | ------------------------------------------------ | ------------------------------------- | ------------------------------------------------------------- | -------------------------------------- |
| unanswered (a live challenge to a friend, 60 s)      | "Jo didn't answer": Send again, Home             | The banner goes                       | The clock; each page reads at the end it was told             | `pair-invite.db`, `pair-invite.online` |
| their rematch offer waits, you send them a challenge | The lineups at once, "Rematch, same rules"       | The lineups at once                   | The send is the yes: `agreed_at` and the start poke both      | `pair-invite.db`, `pair-invite.online` |
| your rematch offer waits, you send them a challenge  | The waiting screen                               | The offer goes, the challenge arrives | The send withdraws the offer (`declined_by`), then the insert | `pair-invite.db`                       |
| their challenge waits, you ask them for a rematch    | Refused: answer theirs (its banner is on screen) | Their challenge as it was             | The ask's pair check                                          | `pair-invite.db`                       |

### Cost (ADR 0084)

One read more per unanswered live challenge on each phone, at its end, in place of safety reads
that would have come anyway. No new function.

## Addendum (2026-11-29): Change on the who sheet

From a friend's Challenge on Friends (and every other way in), the who sheet said the rules Play's
box last chose and offered no way to change them: a player who wanted live with a friend online had
to close it, go to Play, change the box and start again.

**Decision.** The rules line has **Change** beside it (a compact button, its tap target 48 px, named
"Change mode: by turns, Best of 3, Reveal"). It opens the one What to play sheet (`play-sheet.ts`)
against a friend only (no Against row), over the who sheet. Each choice applies as it is tapped,
saved by `rememberPlayChoice` (`src/app/play-choice-device.ts`), the one save the Play tab's box
uses too, which tells the box (it redraws under the sheet). The who sheet redraws in place: the
friend stays picked, each row's line and the one button follow the new rules. Escape, a tap outside
or × close What to play only, focus back on Change; Back closes both. Rules only, still: nothing
is sent before the one button, and the busy guard and the pair rules are unchanged. No new read.

### Accept that never looks idle (same day)

Accepting a friend's live challenge from the banner or a Friends row could look like nothing
happened: the accept writes the start, whose poke reached the phone before the accept's own answer,
and that inbox read no longer listed the challenge, so the banner (its Accept busy) went and the old
screen sat still until the lineup was read; a failure was drawn into the hidden challenge screen.
Now the challenge being accepted stays on the banner and in the lists, its Accept busy and No thanks
held (`whileBusy`), until the lineup shows; a failure resolves as a line in the game's words on the
banner (or the row), the challenge kept, and Accept tries again. A rematch's Accept reads its lineups
before moving, so it shows them drawn. The button stays busy until the next screen is read (the
existing rule, online-prime.ts): no skeleton page in between, since the start's id is known only
from the accept's answer. The time itself is the server's: the accept runs about 14 database round
trips one after another, the lineup's read about 6 more, Ohio to Sydney; the move to Sydney (ADR 0084) is what shortens it.

### Why Live became by turns (same day)

With Live chosen and a friend not online picked, the row said "by turns instead" and the button "Play
Jo by turns", but nothing said why, so the switch read as a bug. One caption line above the button
now says it ("Jo isn't online, so this one's by turns. It waits for them."; "is in a match" for a
friend in one), read with the button (`aria-describedby`). Its room is kept wherever the build plays
by turns, so a pick or a change of rules never moves the sheet (a desktop's centred panel moved 8.5
px when it grew); its words fade on the motion tokens. By turns chosen, or a friend online: nothing
said. The fallback itself is unchanged.

## Addendum (2026-11-29): live and by turns wait side by side

In production, sending a live challenge called off the sender's challenge by turns still waiting (item 7 of
the addendum of 2026-11-27: "live or by turns"). A challenge by turns waits up to 7 days for a
friend who may be asleep; losing it to a live match with someone else, unseen, makes no sense, and
nothing on the sender's screen said it had happened.

**The rules now** (`supersedeOutgoing`, `src/server/db/challenges.ts`):

1. **One outgoing live challenge per player.** A live send calls off the sender's older live
   challenges (to a friend or a link) and takes back their rematch offer, as before. It leaves
   their challenges by turns waiting.
2. **Challenges by turns wait on their own.** A send by turns calls off nothing live (the lobby
   keeps waiting, its friend's banner stays) and no other challenge by turns.
3. **One thing per pair, still.** A new challenge to the same friend replaces the older one to
   them, either kind, so a friend never holds two challenges from one sender; their own challenge
   waiting is answered, not crossed (`their_challenge_waiting`), and one series by turns between
   two at a time (`playing_together`).
4. **Waiting ones count against the limit.** Each challenge by turns may become a series, so a send
   by turns is refused (`too_many_series`, "You have enough games going") once the sender's open
   series by turns and their challenges by turns still waiting reach `MOST_OPEN_SERIES` (3). A new
   one to a friend already waiting for one is a replacement and isn't counted twice. Before, the
   one waiting challenge was never counted, so a sender could reach 4.
5. Accepting a live challenge or saying yes to a rematch stops only your live challenge, as before.

Every rule runs under the players' advisory locks (`lockPlayers`), so two sends at once on two
devices keep them: a live send and one by turns both stand; two by turns to one friend leave one.

The state table's "superseded" row is now a live send superseding a live one, or a new challenge
to the same friend; the old link's card says "You sent a new challenge" with "This one stopped
when you sent the new one." Tests: `live-beside-turns.db` (each rule, both concurrent cases),
`one-challenge.db`, and `live-beside-turns.online` (by turns to Jo, then live to Robin: Robin's
banner comes up and Jo's challenge still waits in Friends).
