# BallBattle

Browser auto-battler: balls with different abilities bounce around a square arena with health
bars until one wins. No player control; you pick balls and watch. This is a portfolio piece, so
code quality matters as much as features.

Where it's heading (PvP best of 3 with blind lineups, soft counters, then a backend):
`docs/vision.md`. Built today: Best of 3 and Best of 5 against a bot (ADR 0017, 0048), three draft
formats (blind, reveal, showdown; ADR 0019, 0021, 0029, 0035) and three bot levels (ADR 0035);
online (previews, staging, and the live site behind the vs Friend switch, ADR 0068), live friend matches in Reveal and Showdown (ADR 0052, 0053), their lineups picked together after accepting (ADR 0080);
accounts, friends, Realtime pokes and play by turns with a friend (ADR 0079, 0082, 0085), on in
production since launch day (29 November 2026, `docs/launch-day-runbook.md`); the social and frame
batches (ADR 0086, 0087); the draft against the bot (ADR 0095), ruleset 25's 35 balls (ADR 0096) and ruleset 27's 40 (ADR 0104, 0105).
A brand-new device's first series is guided (ADR 0090, `src/app/first-series.ts`): Easy bot, the
bot shows first by seed, home shows less until it is over. Next: the online live draft (ADR 0095 phase 2) and stronger counters (ruleset 26). How each
part is switched off or rolled back is in `docs/launch-day-runbook.md`; `node scripts/smoke.ts`
checks the live site after any switch.
Ranked (ADR 0083, `docs/ranked-proposal.md`): trophies over a hidden Glicko-2, by turns first;
groundwork only (rating maths, schema), nothing a player sees until then.
The Play tab (ADR 0055, 0081, `src/app/modes.ts`): a box over Play says what Play starts and opens
"What to play" (who, length, format, the bot's level), remembered per opponent; Play goes straight
in (a new device: the guided first series, ADR 0090; after it, Best of 5 · Reveal · vs Normal bot
to its lineup; vs Friend in online builds sends the challenge and shows its link). The series rules and bots are pure sim code
(`src/sim/series.ts`, `src/sim/bot.ts`), the same functions a server would run, so keep them
deterministic and DOM-free. Every decision is an ADR in `docs/decisions/` (indexed in its
README, with status); the last audit is `docs/audit-2026-11.md`.

Stack: TypeScript (strict), Vite, pnpm, Vitest, ESLint (flat config) + Prettier, Husky +
lint-staged, plain HTML Canvas 2D. No game engine, no physics library, no React.

## Commands

- `pnpm dev`: the dev server on http://localhost:5199. Dev only: `/styleguide.html` (every ball
  design in each ability state, large and at phone size, and the shared UI parts; `?only=ui`,
  `?only=phone-arena`), `/brand.html` (icons and link-preview image drawn by the game's
  renderer; save each canvas as the `public/` file it names and commit it) and `/sounds.html`
  (every sound, each ball's in turn, the busiest fights as sound alone).
- `pnpm build`: typecheck and build to `dist/`. `pnpm preview`: serve `dist/` on
  http://localhost:4199 with the production security headers (`scripts/security-headers.ts`, kept
  in step with `netlify.toml` by a test); check the console for CSP errors after loading anything
  new.
- `pnpm test` (`pnpm test:watch`): the fast unit suite. A test that plays whole series or every
  pair gives itself a time budget (`WHOLE_RUN_TIMEOUT_MS`) rather than relying on Vitest's 5 s.
- `pnpm test:slow`: roster-wide tests that play every matchup for whole matches (`*.slow.test.ts`,
  one file per concern, helpers in `src/sim/balls/roster-support.ts`). Run after changing any
  ball or the combat rules.
- `pnpm test:browsers`: the known match results (`src/golden`, ADR 0023) and flows through the
  real page (`*.browser.test.ts`, ADR 0025) in headless Chromium, Firefox and WebKit. Projects by
  suffix: `wide` 1280 x 800, `full` 1920 x 1080 (ADR 0038), `touch` 375 x 812 with real taps (ADR
  0037), `iphone` 390 x 844 and `safari` 390 x 664 (ADR 0039), `landscape` 812 x 375 and `landscape-small` 667 x 320 (an iPhone in Safari sideways, ADR 0067). Never resize the viewport in a
  test. Browser tests never use a random seed: each file starts as a fresh device on a pinned
  seed (`src/flows/browser-setup.ts`, `fixed-seed.ts`; a flow pins its own with `pinSeed`), and
  every wait names what it waits for (`waitFor`, `until`). Locally, one engine at a time is what
  CI runs (`--project "browsers* (chromium)"`); all three at once can overload a machine. Needs
  `pnpm exec playwright install chromium firefox webkit` once.
- `pnpm test:db`: the API (`src/server`, `*.db.test.ts`) against a local Supabase; start it first
  with `pnpm exec supabase start` (Docker). Migrations are `supabase/migrations/*.sql` (`pnpm exec
supabase migration new <name>`, then `pnpm exec supabase db reset`).
- `netlify dev`: an online build (`pnpm build:online` first) and the API on one origin,
  http://localhost:8888, with `.env` (`node scripts/local-env.ts > .env`). Online play is built
  only where `VITE_ONLINE=1` (previews, the main branch deploy, `build:online`) and served only
  where the functions have `BALLBATTLE_ONLINE=1`; production builds `VITE_ONLINE` from
  `BALLBATTLE_ONLINE`, the vs Friend switch (`node scripts/friend-switch.ts on|off|status`, ADR
  0068). Never switch it on unless the user asks. The Realtime poke (ADR 0082) has three switches,
  on everywhere since launch day: `VITE_POKE` (the build; production builds it
  from `BALLBATTLE_POKE`), `BALLBATTLE_POKE` with `SUPABASE_BROWSER_KEY` (the functions) and the database's flag (no deploy; production on needs
  `--production`): `node scripts/poke-switch.ts status|on|off local|staging|production`. Play by
  turns with a friend (ADR 0085) has two: `VITE_TURNS` (`netlify.toml`: previews and the main branch
  deploy; production builds it from `BALLBATTLE_TURNS`) and `BALLBATTLE_TURNS` (the functions,
  dashboard: the deploy-preview and branch-deploy contexts). On in production since launch day
  (`docs/launch-day-runbook.md`); never switch any of these unless the user asks.
  `pnpm test:online`: two phones through live
  friend matches in Chromium (a whole match, a pick running out, Leave and forfeit, a disconnect),
  against `netlify dev`. After changing `src/server`, restart `netlify dev`: it can keep serving
  the old functions.
- `pnpm lint`, `pnpm typecheck` (`tsc -b`), `pnpm format` / `pnpm format:check`.
- `pnpm balance [seeds] [--ball <id>] [--serial]`: every matchup (both slot orders) across all
  cores; prints the matrix, each ball's shape and whether the targets are met; exits 1 on any
  MISS. Run after any change to a ball's stats or ability or the combat rules; `--ball` plays one
  ball's matchups (a new ball), `--serial` one thread with byte-identical output. `pnpm balance:summary` also rewrites `docs/balance-summary.md` (commit it after such a change);
  `pnpm balance:matrix` writes the matchup sheet, `docs/balance-matrix.csv` (every pair: rates,
  map, band) and `docs/balance-balls.csv` (every ball's counters), from the same fights without
  the sensitivity runs; `pnpm balance:ci` is CI's reduced run (150 seeds, map shape, ADR 0011 addendum).
- `pnpm golden`: rewrite `src/golden/golden-matches.json` after a `RULESET_VERSION` bump. It
  refuses otherwise: results that move without a bump are a bug.
- `pnpm ruleset:freeze`: after `pnpm golden`, freeze the new ruleset as `rulesets/r<N>/` (its
  bundled sim and its known results; ADR 0052). Commit it; it is never rebuilt or edited, and
  `test:slow` replays every frozen ruleset's results against its own bundle.

CI runs format, lint, typecheck, unit tests and build in one job, `test:slow`, `balance:ci` and
`test:db` (against a local Supabase) in their own, the online flows in three shards (each its own
Supabase and `netlify dev`) joined by one job with the required name, and the browser suite in two
jobs per engine (phones, the rest): 14 jobs, 11 required by name. All must pass. A new
`*.online.test.ts` goes in the shard of `src/flows/online-shards.ts` that keeps the measured times
even (its test fails on a file in no shard).

## Architecture rules

1. **`src/sim/` is a pure, deterministic simulation**: no DOM, no `Date`, no `Math.random`, no
   timers, no transcendental `Math` functions or `**` (they differ between engines; `+ - * /` and
   `Math.sqrt` are exact). Enforced by `tsconfig.sim.json` and ESLint. It imports nothing outside
   `src/sim`: a server runs it on its own (ADR 0001). Its public API is `src/sim/index.ts`, bound to
   this build's roster (`verifySeries(raw)`, `createWorld(seed, a, b)`); `src/api` and `src/server`
   import only that file, the client never imports `src/server` (ESLint, ADR 0052).
2. **Fixed timestep**: ticks of exactly `DT = 1 / 60` s. Same inputs + same seed = identical result.
3. **Randomness only from the seeded PRNG** (`src/sim/rng.ts`), its state in
   `WorldState.rngState`.
4. **`src/render/` only reads sim state and draws it.** Transient effects are driven by sim events
   and kept in the render layer (`src/render/effects.ts`). `src/ui/` (the plain-DOM HUD) is
   read-only too.
5. **`src/main.ts` wires it together**; the match on screen and its frame loop are `src/arena.ts`.
   Browser helpers that are neither sim nor rendering live in `src/app/` as small pure functions
   with tests (history is `src/app/navigation.ts`, tested with a fake history). Each screen's
   wiring has its own module in `src/screens/` (the series' `series-setup.ts` and `series-play.ts`
   joined in `series.ts`); a new screen gets its own module there, a route in `src/app/route.ts` (ADR 0020) and a test for its link.
6. **Balls are data**: one file per ball in `src/sim/balls/`, made with `defineBall` and listed in
   `src/sim/balls/index.ts`. Runtime state (`BallState`) is separate from the definition.
7. **Abilities are hooks that return actions** (ADR 0003): hooks (`onTick`, `onWallHit`, `onHitBall`,
   `onDamageDealt`, `onDamageTaken`, `onKnockedOut`) get a read-only context and never
   mutate or use `Math.random` (use `ctx.random()`). A ball's ability state is
   `type XState = Readonly<{ ... }>`. A new action kind goes in the `AbilityAction` union and the
   exhaustive switch in `src/sim/abilities/apply-actions.ts`.
8. **`step(world, definitions)` returns `{ world, events }`** and never mutates its input. Events
   are output only; anything the sim must remember lives in `WorldState`. A finished match is
   returned unchanged.
9. **Battle feel bends presentation time, never sim time** (ADR 0007): hit-stop, slow-mo and the
   intro change when ticks run, not which. Effects respect `prefers-reduced-motion`.

## Workflow

Work on a branch and open a pull request; never commit to `main`. Once every CI check passes (the
CI jobs; Netlify's header, pages-changed and redirect checks are informational, and Deploy
Previews are off, below), merge it yourself with a merge commit (no squash) and delete the branch. Never
merge a red pull request: fix it on the branch. GitHub enforces part of this: the ruleset "main:
CI must pass" requires a pull request (no reviews), merge commits only, and every CI job that runs
on a pull request (11 names, from GitHub Actions; the online shards report through the one job
with the old name, so they need no entry); so `gh pr merge --auto --merge
--delete-branch` waits for them. When
a CI job is added or renamed, update the ruleset's list in the same pull request (repository
Settings → Rules → Rulesets), or merges wait forever for a check that never reports. `release` is
not covered, so Publish still moves it.

A stack of pull requests (each branch on the one before, merged as one by merging the top with a
merge commit): open every PR but the top as a draft. Only the top PR's CI decides the merge (drafts
still run CI, so wait on the top one only). Every push to a branch restarts CI there and on each
merge-up above it, cancelling the runs under way: fix a problem on the branch it belongs to, then
merge it up through the stack once per round of fixes, not after each.

Merging doesn't publish. Production is the `release` branch (Netlify's Free plan charges 15 of 300
monthly credits per production deploy, ADR 0052): publish a batch of merges with the Publish
workflow (`gh workflow run publish.yml`), which fast-forwards `release` to a `main` commit whose CI
passed, after applying its migrations to production (ADR 0068). Publish only when the user asks.
Netlify builds only `main` (staging) and `release` (Deploy Previews are off to save build minutes,
300 a month): don't wait for a preview. The ignore rule (`netlify.toml` `ignore`,
`scripts/netlify-ignore.sh`) skips a build when nothing changed since the last built commit
(`CACHED_COMMIT_REF`) outside `docs/`, `*.md`, `.github/`, `*.test.ts`, `src/flows/`,
`src/server/test/`, `src/*-support.ts`, `src/*/fake-*.ts` and the rule itself (git pathspecs, `*`
crosses `/`); it builds a first build, an unknown base and a retry or manual deploy of the same
commit. `netlify-ignore.test.ts` fails if a page, function or build script imports an ignored file:
name a new test-only helper `*-support.ts` or put it in `src/flows/`. Netlify lists a skip as a
failed deploy, "Canceled build due to no content change" (its log: the ignore command "returned
exit code 0"): that is a skip, not an error. Merge related pull requests close together so staging
builds fewer times.

## Conventions

Each line is a rule; its ADR has the reasoning.

**Rulesets and series**

- Bump `RULESET_VERSION` (`src/sim/ruleset.ts`) in the same commit as anything that can change a
  fight, a bot's choice or a series: stats, abilities, combat rules, counter-map sides, the roster
  or its order, seeds and salts. Add the new fingerprint to `ruleset.test.ts` (never edit an old
  one), then `pnpm golden`, `pnpm ruleset:freeze` and, after the bump, `pnpm balance:summary`
  and `pnpm balance:matrix` (ADR 0022, 0023, 0052; tests check both name the current ruleset). A series records
  its ruleset and is verified by that ruleset's frozen bundle.
- `verifySeries` (`src/sim/series-verify.ts`) alone decides whether a series is valid: `playSeries`,
  the route, a saved series after a reload and a future server all use it; no second check.
  Series data from outside is read only by `decodeSeriesSetup` (`src/sim/series-decode.ts`),
  which `verifySeries` runs first; it takes `unknown` and never throws.
- A new series is Best of 5 unless the player chose a length (`NEW_SERIES_BEST_OF`, ADR 0090
  addendum); only the guided first series is Best of 3. A series' length is `SeriesSetup.bestOf`
  (absent is 3, `mode=bo5` in a link), never a constant (ADR 0048).
- Rules read a series' seeds only through `src/sim/series-seeds.ts` (`roundSeedOf`,
  `firstToShowOf`, `botSeedOf`): a local series and a link derive them from `seed`, a server
  series names them in `SeriesSetup.seeds`, secret until each lock (ADR 0051, 0052). The server
  derives them with `src/server/seeds.ts` and players check them with `src/api/fairness.ts`.

**The server (ADR 0052)**

- `src/server` imports only types from `src/sim` (ESLint): a series is played and verified only by
  its ruleset's frozen bundle (`rulesetSim`, `rulesets/r<N>/sim.mjs`). A missing bundle is
  `ruleset_missing`, never a fallback. `src/server/current-ruleset.ts` is bumped with
  `RULESET_VERSION` (a test checks).
- Deleting players never waits on the vs Friend switch (ADR 0078): with it off, only Forget me
  (`DELETE /me`) and the sweep answer (`alsoWhileOff`); every build offers Forget me, its one
  request the only API path a build without online play may hold (`check-bundle.ts`).
- A write a player's page must hear of pokes them from the database (ADR 0082,
  `20261124120000_poke.sql`): a row trigger with a `WHEN` guard on the columns they read calls
  `game.poke(player, 'inbox' | 'match')`; never a send from a function, never on a no-op (the
  heartbeat), and a test that the change pokes once and a no-op not at all (`poke.db.test.ts`).
- Every route authenticates through `sessionOf` (or `sessionWith`, whose first statement reads the
  profile itself: the series read and pick, one round trip) and starts with `guard` (method and CSRF). Routes
  are thin; rules live in services, SQL in `src/server/db/`. Times in rules are the database's
  `now()`. What a player may see of a series is decided by `viewOf` alone.
- Database tests (`*.db.test.ts`) call handlers through `TestBrowser`; two requests at once use
  `elsewhere(...)` with a second `testDeps()`, since one connection would queue them.
- Queries on one connection go one at a time, never in `Promise.all`: Supabase's pooler
  (transaction mode) never answers two pipelined queries, so the request hangs. The API, the
  database tests and `netlify dev` connect through the local pooler, as on Netlify.
- Migrations are never applied by hand (ADR 0068): Migrate staging applies them on every push to
  `main`, and a pull request whose preview needs its migration first runs
  `gh workflow run migrate-staging.yml -f ref=<branch>` before merging (every deploy preview and
  `main` use staging); Publish applies them to production before `release` moves, or publishes
  nothing. Expand only. An applied migration is never edited: a change is a new migration, pinned
  in `scripts/supabase-tools.test.ts`.
- The two hosted projects (`scripts/supabase-projects.ts`) are checked daily
  (`supabase-daily.yml`: awake, IP forwarding works). The workflows' `SUPABASE_ACCESS_TOKEN` (the
  `supabase` environment, `main` only) expires 2027-11-17.
- What grows with play is deleted by the database itself (ADR 0103): `game.sweep_retention()`
  (pg_cron, every minute; ages in `src/server/retention.ts`), oldest first in bounded batches,
  `skip locked`, every deletion indexed (the foreign keys it sets null too). A new table that grows
  with play gets its age there, in a test and in `privacy.html`.
- What the server stores, for how long, and who handles it is written in `privacy.html` (ADR
  0069; `scripts/legal-pages.test.ts` reads it against the constants). A change to any of them changes the
  policy, and its date, in the same pull request.
- The client tells failures apart (`callApi`, `failureKindOf`): "You're offline" only when the
  device is offline or no response came; a timeout, a server error and a refusal each say so
  with Try again (`online-failure-text.ts`).

**Accounts (ADR 0079)**

- Behind `BALLBATTLE_ACCOUNTS` (functions) and `VITE_ACCOUNTS` (`ACCOUNTS_BUILD`): on in previews,
  staging and (since launch day) production (`friend-switch.ts --accounts`). Off, every
  `/api/v1/auth/*` answers `accounts_off`; guests are unchanged.
- Rules read `profiles.account_at` (`Session.account`), never a token's `is_anonymous`. A guest
  links to the same user id; an existing account is "Switch to it?", which deletes the guest.
- Signed in or out is what `/me` says (`who-am-i.ts`), asked only where the `__Host-bb_player`
  hint cookie or a remembered player says there may be one; the device's keys are a cache. Home's
  account button opens the account screen, the one place for the player (Log out, Delete account,
  a guest's Forget me); settings hold only per-device choices, except Forget me in a build without
  accounts (ADR 0078). Unknown (offline, failing), the button claims nothing.
- No sign-in starts or finishes during a live match or lobby (`whileNotLive`, `in_a_match`).
- Sign-in steps live in sealed `__Host-` cookies (`sealed-cookie.ts`, 10 minutes); Google's state
  is also marked used in the database. Google runs only where its client is set (exact redirect
  URIs: local and staging, never previews).
- Usernames are checked on the server only (`username-rules.ts`, our own blocklist); the name
  shown is `coalesce(username, display_name)`. One change per 30 days by `now()`; no free-name
  check, every try is counted. `/health` reports sign-in's settings as `accounts`, never a 503.
- Friends (ADR 0079 addendum of 2026-11-23) are between accounts only, one `game.friendships`
  row per pair, named to the page by its own `id` (never a user id). A lookup is one exact username
  or code, counted first per account and network; a decline is kept 30 days and still reads as sent
  to its sender. Friends is its own tab (ADR 0081), not part of the account screen.
- A friend's status change pokes their open friends with `friends` (ADR 0099): row triggers on a
  change, never a heartbeat, and `game.sweep_friend_status` (pg_cron, 10 s) for what the clock
  decides; one rule, `game.in_a_match`, for the poke and the read.
- The inbox (`/me/inbox`, ADR 0079 PR (d)) is read on `inbox-poll.ts`'s time only: on a poke,
  with a 120 s safety read (30 s without pokes, with friends; never while hidden); keep the read
  complete. Status, turns, games and endings come from one statement each; a friend's live
  challenge is the one incoming banner (ADR 0086), never over a fight.
- Auth makes a user or sends an email only for a ticket written just before (ADR 0082): its hooks
  (`20261124090000_auth_hooks.sql`) refuse anything else, and the Send Email hook delivers the code
  itself (`game.mail_relay`). A new Auth call that signs up or sends a code writes its ticket with
  `expectAuth` (`auth-tickets.ts`).
- Email codes are counted before Auth is called (`LIMITS.codes*`, `spendAll`): the player's own
  limits first, then everyone's caps (90 a day, 2,700 a month), which answer `email_busy` alike.
  An email answer never says whether an address has an account.

**Live friend matches (ADR 0053)**

- A live series is a series by turns with a clock: timers in `src/api/live.ts` (30 s a pick, 6 s to
  Fight!: Get ready, then the whole 3-2-1, ADR 0054; away after 6 s, 30 s grace, 60 s to arrive),
  every time the database's. A Reveal match's first pick opens 6.5 s after the start, after the
  coin toss both phones play together from the server's time (ADR 0061). A phone that learns of a round too late for the whole 3-2-1 says Get
  ready until Fight!, never a count joined part-way (`countdownLine`). What the clock
  decided (the start, a random pick as of its deadline, a forfeit) is settled on read, on a pick and
  in the sweep, earliest first (`live-service.ts`); never on a host's clock.
- Presence is `game.presence` (per series and side), written by the player's own read of the
  series in the same statement; `/me/match` (home) is never a heartbeat.
- While a live fight plays, a read that changes nothing is the heartbeat only: no layout, no
  arena redraw, no re-staging (`online-play.browser.test.ts`). Per-frame DOM writes go through
  `setText`, `setHidden` and `setAttr` (`src/ui/dom.ts`), which write only a change.
- The server times each round's fight (`fight_at`, `ends_at`) with `attemptWatchMs`, which must stay
  longer than the page's own presentation (`live-watch.test.ts`); picks before `ends_at` are
  refused. The page starts each fight with a timer for its server time (`online-live.ts`), plays
  it at 1x, and shows nothing of a round before its `ends_at`.
- One live match or waiting lobby per player (`in_a_match`), held by a per-player advisory lock,
  and one outgoing challenge (ADR 0089 addendum of 2026-11-27): a send calls off the older one in
  the same transaction, a send to a friend who waits for you accepts theirs, an accept stops your
  lobby, a live No thanks ends it. A waiting challenge ends by Cancel challenge or Back once asked;
  anything else keeps it until the server's staleness (`LOBBY_SEEN_MS`). Every state pair is in
  that addendum's table and `friend-states.online.test.ts`. While a player is in a live start or
  match, every send and every other accept is refused, live or by turns (`one-game.ts`); two
  players have one challenge, start or game by turns between them at a time; Play waits for
  `/me/match` unless the page knows of a match (`home-play-state.ts`). Live is Reveal and
  Showdown only. Play
  by turns is offered only where `TURNS_BUILD` (ADR 0085): What to play's How, the lineup in place,
  "Your turn" from the inbox.
- A rematch reaches the other player anywhere (ADR 0070, `rematch-watch.ts`): the incoming banner on
  any screen but over a fight (ADR 0086), Accept straight to the lineup, the asker told of a no.
- A rematch (ADR 0055) is a row in `game.rematches` (`src/server/rematch.ts`): asked within 2
  minutes of a live match's end, answered within 30 s, then the lineups picked together (below).
  Its timers are read against `now()`, never written; every move locks the old series' row in a
  statement of its own before reading.
- Every live start is a start (ADR 0080, `game.starts`, `src/server/start.ts`): a live challenge is
  sent without a lineup; Accept (or a rematch's yes) opens one screen (`?start=`). It is a draft
  (ADR 0095 phase 2, `start-draft.ts`, `draft-clock.ts`) whenever today's ruleset's bundle knows the
  draft: picks in the snake order, every pick public, 12 s a pick (`DRAFT_PICK_MS`, the first 6.5 s
  longer), each written as `{pick, index}` (a stale index changes nothing); a pick that runs out is
  taken at random from its own HMAC seed as of its deadline, on read, on a pick and in the sweep.
  The series' id and seed key are fixed at the agreement, so the draft's toss is the series' own
  (the other side shows first; no second coin). Both must open it within 30 s or lose by
  `start_missed`; Leave match forfeits (`left`); the last pick makes the series (`lineup: 'draft'`).
  A start from an older ruleset, or in flight across that deploy, picks at once in secret as before
  (60 s, 75 s Best of 5; finished at random, `start_missed` for one who never opened it). A start is
  the players' one live match from the Accept, settled on read, on the one-match check and by the
  sweep.

**The sim**

- Sim types are `readonly`. The order within a tick is documented on `step` (`src/sim/step.ts`);
  keep it, and its event order, when adding a phase. Every hook in a phase sees the same snapshot.
- Status effects (ADR 0009) come only from `applyStatus` or a zone's `status`, refresh rather than
  stack and expire at the start of their expiry tick; a new kind extends `StatusKind`. A ball that
  shrugs one off declares `statusResistance` (ADR 0016).
- Each ball keeps its own speed: the tick rescales every live ball to its cruise speed. An ability
  that changes speed declares `cruiseSpeed(state, stats)`, never sets velocity in hooks (ADR 0008).
- Turning another ball is the `steer` action (ADR 0026); passing through is `phasedOf(self)`
  (nothing touches it, but it is still aimed at and pulled, ADR 0049); summoned objects are minions
  (`src/sim/minions/`); aimed attacks pick with `nearestTarget`, which includes enemy minions and
  aims at a ball's `decoyOf` point (the Mirage's copy) through the hook context's `aimPointOf`
  (ADR 0077).
- Taking less of a hit is `incomingDamageOf(self, amount, tick)`, applied on both damage paths and
  shown by `hitReduced` (ADR 0045, 0047, 0049); it may also take more (the Balloon's shots, a
  damage event's `raised`), and an `unblockable` damage action skips it (the Banshee's wail, ADR
  0075). A held ball (the Kraken's `held` status) cruises at `HELD_SHARE`. Hitting harder is
  `contactDamageOf(self, stats, target)`, never a `damage` action on hit (ADR 0015), which may read
  the target's speed as it came in, before the bounce (the Hunter's prey, ADR 0091); by how head-on it hit
  is `bumpTimesOf(directness)` (the Jouster's lance, a damage event's `times`, ADR 0077). A returning projectile
  uses `returnAfterTicks`; a zone an enemy can set off declares a swept `trigger` (ADR 0043).
- Every ball uses `STANDARD_BALL_RADIUS`; the listed exceptions go through `radiusOf`: the Titan
  grows, the Slime's halves are smaller (ADR 0008, 0034, 0060).
- A side can be more than one ball (a Slime's halves, ADR 0059): enemy checks read `sideOf`
  (`src/sim/side.ts`), never ball ids, and the client shows a side as one (`sideHealth`).
- The pass-through property (`pass-through.slow.test.ts`, closing speed below 0.6 of the
  detection limit) must not be loosened; past it, implement swept ball-to-ball collision.
- Sim tests share `src/sim/test-support.ts` (`run`, `withBalls`, `deepFreeze`, the ability-free
  fixture balls `red` and `blue`); test-only balls with hooks are declared in the test.
- World coordinates are world units (`ARENA_SIZE` = 1000), never pixels.

**Balance and counters**

- The targets are in `scripts/balance.ts` (`TARGETS`) and `scripts/counter-map.ts`, checked by `pnpm balance` (ADR 0045 group 4):
  every ball 45-55% overall, no matchup worse than 22/78, draws under 5%, median match 12-30 s,
  ±5% health moving win rates at most 15 (warn) / 20 (fail) points, Vampire healing ≥ 25% of max
  health, comebacks 10-20%, every pair inside its counter-map band, at most 6 strong wins and 6
  strong losses per ball, and 2+ of each for every ball added after ruleset 22 (`STRONG_LIMITS`,
  ADR 0076; no ball is allowed over by name since ruleset 23, ADR 0077).
- Three levels (ADR 0073), one rule from the full run: 65% or more is a strong counter (▲▲, pass
  68-75%, fail over 78%), 58% up to 65% an edge (▲, pass 59-64%), under 58% even (pass with no side
  over 55%). Each favoured map entry names its `level`; a pair outside its band is mislabelled
  (no grey zone, no NEAR in a full run; CI's 150 seeds keep a NEAR allowance). Inside the band but
  off its aim is a WARN. A full run counts the measured strong counters, CI's the map's.
- Shape, a warning (ADR 0076): every ball aims for 2-4 strong counters each way, the counts within
  1 (a fifth where one visible mechanic gives it, `FIFTH_FROM_ONE_MECHANIC`), edges not counted,
  except the even pick (`EVEN_PICKS`: the Brawler, beating nobody and losing only to Thorns and the Golem, ADR
  0013, 0049). Balls off it are listed by the run, never excused by name (`docs/vision.md` has why).
- The bots read the levels (Normal ranks by them, Hard plays 70 / 60 / 50 / 40 / 30%). An older
  ruleset whose fights are today's (`SAME_FIGHTS_AS`) keeps its bots (`botFor(opponent, ruleset)`)
  so its series still verify; the first ruleset that changes a fight empties it (ADR 0073).
- Counters come from mechanics (ADR 0010): a new ball adds an entry for every pair
  (`src/sim/counter-map-*.ts`) and its mechanical reason, keyed "x|y", in
  `src/ui/balls/reasons/` (a chunk of its own, ADR 0098); measure what its mechanic moves before choosing its
  counters. Stats tune how strong a counter is, never whether it
  exists; a planned counter that never appears is replaced, not forced (ADR 0015). Identity rules
  are pinned in `identity.test.ts` and `ability-share.slow.test.ts`; breaking one is a design
  decision. Longer fights make matchups steeper (ADR 0004).
- No interaction rules (ADR 0045): every ability does one clear thing on any ball, and no rule
  exists only where two abilities meet. A counter must be guessable by watching.

**Tests**

- Tests sit next to the code as `*.test.ts`. A behaviour test is shown to fail with the behaviour
  disabled before it is trusted.
- A new screen state or format must pass `no-dead-end.test.ts` (ADR 0027); a new screen gets a key
  in `screenKeyOf` and a flow in `history-rules.test.ts` (ADR 0025).
- Browser flows start as a device past its guided first series (`browser-setup.ts`, ADR 0090); a
  first-visit flow starts with `openAsNewDevice`. A key a first page load writes must never mean
  "played before" (`PLAYED_KEYS`).

**UI**

- The quality bar (ADR 0086, 0087; all four batches built, ADR 0086 addendum "Batch 4 as built"), a
  rule a line:
  - New UI gets a mockup in the game's real styles first (a throwaway page under `pnpm dev`), at
    390 × 664 and one beside or desktop view.
  - An action is a button or a sheet row; a text link only navigates and keeps its "›" (never on
    Close, Cancel, Copy or Remove).
  - One button and row system (`button.css`, its tokens): 48 px buttons with 16 px padding, compact
    40 px beside what they act on, the main action full width, one stack gap, full-width rows ("›"
    only when they open something), the danger group apart; `controls-look` checks every screen.
  - One place per piece of information: the same news never shows twice at once.
  - No doubled controls: one close per overlay (the shared × last in its head, `close-button.ts`;
    tap outside, Escape and Back as well), one primary per card.
  - Destructive actions sit apart in the danger look, one level deep, confirmed with what they do;
    Cancel is the safe default. A row offers at most one inline action, only when it can succeed;
    the rest is in that person's sheet.
  - Focus rings for the keyboard only (`:root:not([data-input='pointer'])`, `input-modality.ts`);
    a sheet or dialog focuses its title.
  - Every state is designed: empty, loading (a sized skeleton, only after 150 ms), error (one
    failure card with Try again), offline, the other person gone; a refusal in the game's words.
  - One frame: the lead slot, title, `?` and gear (always last) sit on the same pixels on every
    non-fight screen at a size (`frame-anchors`). Every such screen opens with `createScreenHeader`
    and sits in the frame (`frame.css`) in a column kind (list, reading, wide, grid); the shell
    is `shellOf` (tab, browse, task, fight); a sheet is `sheet.ts`, with its confirm step.
  - Nothing jumps: no load or screen change moves the header or the content's left edge, no
    scrollbar shifts a page, and a first visit's layout shifts stay ≤ 0.02 (`first-paint`).
  - Static content first, in its final place; sections never reorder after a read (an empty state
    takes the section's place).
  - One read per answer: a screen reuses what the page already read; a new function call says in
    its pull request why it fits ADR 0084's budget.
  - Motion from the tokens only outside the arena (`--motion-*`, `--ease-*`,
    `motion-tokens.test.ts`): calm, no overshoot; reduced motion fades or doesn't move.
- Phone first (about 375 px), then a deliberate layout for larger screens (ADR 0020, 0031):
  re-arranged for the space, never the phone column centred. Desktop rules go in the one query
  `(min-width: 64rem) and (min-aspect-ratio: 5/4)` beside the phone rules. Between them, any
  landscape screen (a phone turned sideways) is the beside layout, `(min-aspect-ratio: 5/4)`
  verbatim: the court at full height, the panel beside it (ADR 0067, `layout-queries.test.ts`). Prefer the page scrolling to inner scroll boxes, except the beside layout's panel mid-fight, which scrolls inside itself so the browser bar never moves and the court keeps its size (ADR 0067 addendum); keep sensible maximum widths (`--sheet-width`). Check every screen at 375×812, 1280×800, 1440×900 and
  1920×1080.
- The arena shows only when something fights; setup and reading screens take the whole phone
  screen and show no arena on a desktop, and start at the top; only the panel beside a match
  centres (ADR 0020, 0025, 0031, 0039).
- The phone arena is the screen (ADR 0039): the court as wide as the page allows; mid-fight the
  court, both health bars and speed fit with no scroll, also at 390 × 664. Anything opened
  mid-fight scrolls the page, never squeezes the court; measure a new part under the court against
  `phone-arena-flow.ts`. Respect the safe areas.
- No dead ends (ADR 0027): every screen state offers a way forward; a series screen renders only
  the actions of `seriesScreenOf`.
- Teach in the arena, once (ADR 0036): read from sim events (`ability.shownBy`, a damage event's
  `via`), shown once per device (`src/app/tips.ts`), switchable in settings. A ball with an ability
  to point at names it, its event and where its tip goes (`ability.tipOn`: zone, minion, struck,
  copy or self; a shot's on the shooter), never a special case in render code (2026-11-23
  addendum); the tip's cream (`--color-tip`) is worn by no ball, and nothing pauses. Every ball has a folded "How it works" on its manual page,
  written from the ability's constants (ADR 0049), in `src/ui/balls/how-it-works/` (the manual's chunk,
  never the definitions: ADR 0105 addendum).
- Show less by default (ADR 0025): information on a tap, a `<details>` or a "more" link; symbols
  over sentences where clear. Every symbol is understood without explanation or explained once in
  the legend (`symbol-legend.ts`), has words in its accessible name, comes from
  `src/ui/balls/marks.ts`, is named with `markSymbol`, and its meaning lives in `src/ui/symbols.ts`.
  A matchup mark names both balls and who has the edge (`matchupTip`); one a phone player must read
  is its own 44 px target beside the control; nothing relies on press-and-hold (ADR 0037).
- One look per screen state (ADR 0038, 0044): a part several screens show is one component
  (`match-story.ts`, the pick banner and rows, the series bar, `balls/pairing.ts`, the ready card
  centred on the court); `one-of-each.test.ts` fails on a copy, `look-checks.ts` on a context rule
  that restyles a shared part, and `src/flows/consistency-flow.ts` checks the legends at four sizes.
  The legend and settings are one info panel (`info-panel.css`, `.panel-close`). Escape only ever
  closes things.
- Home by opponent (ADR 0055, 0081 Option B): the box over Play says what it starts (`PlayChoice`:
  who, and each opponent's rules, remembered per opponent) and opens the "What to play" dialog
  (`play-sheet.ts`), whose Against row is `PLAY_CHOICES` (Ranked and Casual join it later); it
  sets rules only, never people. Play goes straight to the bot's lineup or, against a friend,
  signed in, opens "Who do you want to play?" (`who-sheet.ts`): a tap only selects, its one button
  sends; every other way to play a friend opens the same sheet (ADR 0089 addendum); a guest's
  Play sends the link (no rules step). Profile
  shows three matches; All matches is its own screen (`?view=matches`), paged by `/me/matches`.
  Formats are always Reveal, Showdown, Blind (`SETUP_FORMATS`). The vs Bot setup is the one
  `rules-step.ts` screen, and its choices rewrite its own entry; there is no vs Friend setup (an
  old `?view=send` lands on Play). A lineup's in-app Back without
  history goes to its setup. `?mode=bo3` links open the vs Bot setup; `?view=modes` opens home; a
  lineup URL's format is its own (none is Blind). The 16+ question comes first in the vs Friend
  flow, on a device without a guest. While a series is held (`held()`), home's Play is Resume
  series and New series forgets it (`forget()`).
- Settings (ADR 0040, 0044, 0081): one menu (`settings-menu.ts`) behind exactly one gear per
  screen, at the top right and last in the header row, after any `?` (ADR 0087), in one form and width on every screen (no compact form;
  nothing around it makes a layer, `settings-one-look`). It floats by its gear, never moves the
  layout, closes on the gear, Close, Escape or a tap outside (focus back on the gear), keeps off
  the court where it can (else the arena holds an offline match until it closes; a live match
  never waits, so there it scrolls inside the room beside the court, ADR 0054), and holds only real
  per-device choices.
- Back follows one rule (ADR 0025, `src/app/history-rules.ts`): move with `navigation.go`, never by
  choosing push or replace. Leaving an undecided series holds it; Back never drops it. The four tab
  screens have no in-app Back (the bar and the browser's Back lead away); a screen opened from a
  tab keeps its Back (ADR 0081).
- A series survives a reload (ADR 0042): the controller saves after every change through `keep`
  (`src/app/series-save.ts`, `localStorage`, never the URL); `restoreSeries` trusts a save only if
  `verifySeries` accepts it. Leave series and New series clear it; Back holds it; a fight under way
  restarts from its Fight! moment. Browser flows that reload use a frame
  (`src/flows/reload-support.ts`).
- A button that waits on the server is busy through `busyOnClick` / `holdBusy`
  (`src/ui/busy-button.ts`): a handler that returns a promise is a request. Never a second
  spinner or a disabled button for it. A button that moves to another online screen stays busy
  until that screen is read (`online-prime.ts`); no "Loading…" page between screens. A screen
  that loads on its own (a cold link, a reload) shows its skeleton (`skeleton.ts`, ADR 0054);
  skeletons keep their place from the first frame, unseen until 150 ms (`unseenAtFirst`). Every
  wait on another player shows the one waiting ball (`waiting.ts`, ADR 0087 addendum of 2026-11-27,
  later). `slow-walk-flow.ts` walks every screen with the API
  slowed and failing (ADR 0087 addendum of 2026-11-27): a new screen or state joins it.
- A tap shows on what it presses (ADR 0070, `press.ts`): a finger marks the control
  `data-pressed`, styled exactly as its hover, and every hover sits in `(hover: hover)`
  (`press.test.ts`).
- A chosen option has one look (`choice.css`, ADR 0054): a control marks its options `.choice`
  and the chosen one with `aria-pressed` or `aria-checked`; no other stylesheet draws a chosen
  state (`choice.test.ts`).
- Colours, sizes and type come from roles in `src/styles/tokens.css`; renderer colours and sizes
  from `src/render/theme.ts`. The look is Sticker Pop (ADR 0032): one self-hosted family (Bricolage Grotesque, CSP `font-src 'self'`), calm
  platform screens, the energy in the arena. Every ball keeps 3:1 against the floor; text in a
  ball's colour goes through `readableOn` (4.5:1, `arena-contrast.test.ts`). A component's
  stylesheet sits beside it and is imported in `src/style.css` in cascade order (create the file
  before its `@import`).
- Ball and matchup text is read from the definitions and the counter map
  (`src/ui/balls/matchups.ts`, ADR 0024); it says "favoured", never a measured win rate.

**Sound (ADR 0064)**

- Sound is made in code (`src/sound/`), read from the arena's ticks like the effects: never from
  the sim, which never knows it exists. Fight sounds are made after their frame, never in it.
- A ball's ability has sounds of its own that say what kind of hit it is (`ball-sounds.ts`); a new
  ball adds its cues to `cue-names.ts`, a voice, a cue rule and a gate rule (`rules.ts`), and the
  tests fail until each is heard in a real fight and unlike every other ball's.
- Keep the style: sines and soft triangles on C major pentatonic (`voices/scale.ts`), square and
  sawtooth only through a low-pass, nothing but the series result over a second.
- Every control sounds once per tap (ADR 0070): key moments `tap` (`data-sound="tap"`), Back and
  Close `back`, a control with its own sound `own`, every other a soft `press`; walls are silent; the home demo is silent; a live
  fight caught up headlessly is silent.

**Code**

- Keep files under 300 lines (ESLint `max-lines`); split by responsibility first.
- Conventional Commits, small and single-purpose; the body explains why. Significant decisions
  become numbered ADRs in `docs/decisions/` (and a row in its README).
- Stop any dev server or background process you started, and check its port is free (the `vite`
  child can outlive `pnpm dev`).
