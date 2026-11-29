# BallBattle

[![CI](https://github.com/Lyfe4/ball-battle/actions/workflows/ci.yml/badge.svg)](https://github.com/Lyfe4/ball-battle/actions/workflows/ci.yml)

**Pick your balls. Watch your plan fight it out.**

A browser auto-battler about building a lineup: balls with different abilities bounce around an
arena until one wins, and every decision is made before the fight starts.

### ▶ [Play it at battle-ball.netlify.app](https://battle-ball.netlify.app/)

![A real match from the live build: the Storm calls down lightning while the Necromancer's skull minion hunts it, ending in a knockout and the Winner sticker](docs/images/battle.webp)

## Features

- **35 balls, each with one mechanic you can watch:** lightning, poison, lifesteal, a sniper's
  laser, a magnet's pull, a ghost that phases, a necromancer's skull minions, a boomerang, bombs,
  a shield and spear, a curse, webs on the walls, a battery that stores big hits, a slime that
  splits in two, a floating balloon, a wail nothing blocks, a kraken's tentacles, a mirage's
  decoy copy, a jouster's lance, a hunter's snares, a tortoise's shell, a sun god's flare, a sea
  god's wave, a hydra that grows heads, and more.
- **Best of 5 against a bot** (five balls, first to three; Best of 3 in the vs Bot setup) at three
  levels (Easy, Normal, Hard) in three draft formats: Reveal (take turns showing first, after a
  coin toss; the main mode, one tap from home), Showdown and Blind
  ([ADR 0048](docs/decisions/0048-best-of-5.md)). Against the bot, Reveal and Showdown lineups are
  **drafted** by default: both sides pick in turns from one pool, six balls each for a Best of 5,
  and a ball one side takes is gone for the other ([ADR 0095](docs/decisions/0095-draft.md)). A
  brand-new device's first series is a guided
  Best of 3 against the Easy bot ([ADR 0090](docs/decisions/0090-first-five-minutes.md)).
- **Live friend matches** (staging, and the live site while vs Friend is switched on, [ADR 0068](docs/decisions/0068-hosted-projects.md);
  [ADR 0053](docs/decisions/0053-live-friend-matches.md)): send a link, wait in the lobby, and play
  Reveal or Showdown together. 30 s a pick, fights that start at the same moment on both phones at
  the server's time, and a fair-play check at the end against seeds committed at the start.
- **Soft counters:** most pairs lean one way, so a pick matters, but no fight is decided before it
  starts.
- **Teaching in the arena:** a ready moment before a fight (both balls where they start, what to
  watch for a pairing you haven't met, then Fight!), a short label the first time you see each
  ball's ability, a chip in the attacker's colour for damage you can't see, and "How it was won"
  after every match, led by its result ([ADR 0036](docs/decisions/0036-teaching-in-the-arena.md),
  [ADR 0037](docs/decisions/0037-clarity-fixes.md)).
- **A ball manual and matchup chart**, read from the same data the game runs on, so they never go
  stale.
- **Every fight is a link.** A match or a whole series replays exactly from its URL.
- **Sound made in code**, with a voice for every ball, so a counter can be heard working: the
  Chrono's rewind plays backwards, the Thorns' spikes shing, the Bloom chimes open and is pinched
  shut (ADR 0064). On by default; it follows an iPhone's silent switch.
- **Phone first**, with a deliberate desktop layout, reduced-motion support and smooth motion at
  60, 90 and 120 Hz, and at 30 in iPhone Low Power Mode (ADR 0063).

## Tech stack

TypeScript (strict), Vite, plain HTML Canvas 2D and plain DOM. No game engine, no physics library,
no UI framework. Tested with Vitest, in Node and through Playwright in Chromium, Firefox and
WebKit. ESLint, Prettier, Husky and GitHub Actions. Deployed as a static site on Netlify with a
strict Content Security Policy. Pull requests run CI (Netlify's Deploy Previews are off to save
build minutes); `main` deploys to staging, and production is published in batches from the
`release` branch by a manual workflow (`.github/workflows/publish.yml`).

## Engineering highlights

- **A deterministic simulation, checked across three browser engines.** The game logic is a pure
  function of the seed and the balls: fixed 60 Hz ticks, a seeded PRNG, and no `Math.sin`,
  `Math.pow` or other functions whose results can differ between engines (an ESLint rule bans
  them). Every recorded match (each pair of balls on two seeds, `src/golden`) must come out
  bit-identical in Node, Chromium, Firefox and WebKit on every push. That is what lets a link replay a fight exactly, and a future server verify a result.
- **Counters built from mechanics, held by an automated balance suite.** Stats can't make a ball
  beat one opponent without beating everyone (ADR 0010). So each favoured matchup needs a written
  mechanical reason, like "arrows never touch the spikes". `pnpm balance`
  plays every matchup headlessly across all CPU cores and checks it against its band. A reduced run
  gates every pull request in CI.
- **Ruleset versioning, so shared links never silently change.** Every link records the ruleset it
  was played under. A test fingerprints the game's behaviour, so any change that could alter a fight
  fails until the version is bumped. An older link says so instead of replaying a different fight.
- **Measure ideas before building them.** Letting players aim the launch was prototyped and
  measured across every matchup, three times. It either barely mattered or broke the counters, so
  it was dropped and the skill stays in the draft. The write-ups are kept:
  [aiming](docs/experiments/aiming-measurements.md), [bigger balls](docs/experiments/bigger-balls-experiment.md),
  [aiming v2](docs/experiments/aiming-v2-experiment.md).
- **Decisions are written down.** Short architecture decision records in
  [docs/decisions](docs/decisions/README.md) (indexed, with each one's status) explain why the code
  is the way it is, including what was tried and dropped.

## Screens

![Home, the Best of 3 lineup, a round in play, a ball's manual entry and the matchup chart, at phone width](docs/images/screens-phone.jpg)

| A round on a desktop                                                 | A manual entry on a desktop                                                  |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| ![A Best of 3 round at desktop width](docs/images/round-desktop.jpg) | ![The Magnet's manual entry at desktop width](docs/images/entry-desktop.jpg) |

## How it plays

The home screen plays a demo match behind the pitch. Its main button, **Play**, is the game: the
last series set up against the bot, straight to choosing your lineup (a brand-new device plays a
guided Best of 3 against the Easy bot first, then Best of 5 · Reveal · vs Normal bot). Under it is
a card per opponent: **vs Bot** opens its setup (Best of 5 or Best of 3, Reveal, Showdown or Blind, and the bot's level), and **vs Friend** (in online builds)
starts a live match. **Free play**, where you choose both balls of one match to try things out,
and the **Ball manual** sit below. While a series is held (left with Back, or after a reload), Play
becomes **Resume series**, with its format and score, and a quiet **New series** starts afresh
([ADR 0055](docs/decisions/0055-home-and-online-screens.md)). Every screen is designed for a phone first and has a
URL, so Back works and any screen can be linked
([ADR 0020](docs/decisions/0020-screens.md)). Screens show little by default: symbols explained
once in a legend, details one tap away, and Back that undoes exactly one move
([ADR 0025](docs/decisions/0025-show-less-and-back.md)). A gear beside every `?` opens
**Settings**: speed, sound (on or off, and its volume), and whether ability hints and
what-to-watch cards show
([ADR 0040](docs/decisions/0040-settings.md)). It keeps off the court, and where a phone is too
short for that the match waits while it is open
([ADR 0044](docs/decisions/0044-one-story-look-and-settings-off-the-court.md)). On a phone the court takes the whole width
whenever it shows ([ADR 0039](docs/decisions/0039-the-phone-arena-is-the-screen.md)).

The **Ball manual** lists every ball with what it does and who it is strong and weak vs, each with
the reason, and a **matchup chart** of the whole counter map. Both are read from the ball
definitions and the counter map, so they never go stale.

In a match, two balls collide elastically and deal damage scaled by how directly
they hit; the match ends by knockout or at a 60-second time limit.

| Ball        | Ability                                                                                                |
| ----------- | ------------------------------------------------------------------------------------------------------ |
| Brawler     | None. The hardest plain bump. The plain default: beats nobody, loses only to Thorns.                   |
| Speedster   | Fastest ball. Each wall bounce adds speed and bonus damage; a hit cashes it in.                        |
| Vampire     | Heals most of what its bumps deal, on little health; a hit from afar makes it thirsty: faster for 1 s. |
| Archer      | Lowest contact damage, but shoots an arrow where its enemy is heading every 1.8 s.                     |
| Storm       | Calls a big lightning strike on its enemy every 1.75 s, landing 0.9 s later.                           |
| Frost       | Slowest and sturdy. Every hit slows its enemy right down for a while.                                  |
| Thorns      | Spiked: every bump it takes hurts the attacker back, the harder the bump the more.                     |
| Venom       | Light bumps that poison its enemy: a few small poison hits follow each bump.                           |
| Berserker   | The most health. Every hit it takes builds rage (up to 3); its next bump lets it all out.              |
| Sniper      | Locks onto its enemy with a laser, then fires one heavy shot down the line.                            |
| Hunter      | Hits slow prey hardest, and leaves snares on the court that hold what runs into them.                  |
| Quake       | Every wall it hits sends out a small, wide shockwave, as often as five times a second.                 |
| Magnet      | Pulls its enemy in every 2 s, and at once when hit from range, forcing a brawl. Hits hard.             |
| Ghost       | Phases 1 s in every 4: nothing touches it then, and it hits what it passes through.                    |
| Necromancer | Keeps a skeleton out that bites its enemy and draws aimed attacks; a new one rises soon after.         |
| Chrono      | Rewinds a big hit (a shot, a strike, a blast or a knockout), then recharges for 10 s.                  |
| Titan       | Grows bigger as the match goes on, and its bumps grow with it. The one ball that changes size.         |
| Tortoise    | Its shell takes 3 off every hit, so small hits land half.                                              |
| Inferno     | Leaves a trail of fire that burns whoever crosses it, one burn at a time, and burns up skulls.         |
| Ra          | Left unhurt for 5.5 s, it flares, burning every enemy near it; any hit restarts it.                    |
| Boomerang   | Throws a boomerang that hits on the way out and on the way back, then catches it.                      |
| Bomber      | Drops one big bomb every few seconds; it blows when an enemy runs into it, or its fuse runs out.       |
| Spartan     | Plants its shield (half speed, every hit does half) for 2 s, then throws its spear.                    |
| Bloom       | Left alone for 2 s, it regrows five health a second; any hit closes it into a bud to wait again.       |
| Hex         | Its bump curses; 3 s later the curse bursts for 27% of that ball's full health.                        |
| Spider      | Webs every wall it bounces off; a ball that bounces off a web is slowed and nipped.                    |
| Battery     | Stores a third of every big strike or blast it takes; its next bump lets it all out.                   |
| Slime       | At half health it splits in two smaller, faster halves; the enemy must finish both.                    |
| Hydra       | Every big hit it takes grows a head (up to five): harder bites, a little slower.                       |
| Balloon     | Floats: area hits (strikes, blasts, shockwaves) do half, but shots hit it harder.                      |
| Banshee     | Every few seconds it wails all around it; nothing blocks or reduces the wail.                          |
| Kraken      | Tentacles rise under its enemy, hold it and crush it; bigger balls take more.                          |
| Poseidon    | Its waves sweep enemies toward the far wall; one that hits that wall within 2 s crashes.               |
| Mirage      | Shows a shimmering copy beside it, and aimed shots and strikes go for the copy.                        |
| Jouster     | Its lance hits triple when it bumps head-on, but a glancing bump only scratches.                       |

Every ball but the Titan (which grows) and the Slime's halves (smaller) is the same size and keeps its own speed through collisions; a hit's damage depends
on how directly it lands, not how fast.

### Counters

Picks matter: many pairs lean one way. A counter is _favoured_, never decided, at one of three
levels ([ADR 0073](docs/decisions/0073-three-honest-levels.md)): a **strong counter** (▲▲) wins 65%
or more (aiming for 68-75%, never over 78%), an **edge** (▲) 58% up to 65%, and anything closer is
**even**. Each one comes from something you can watch happen
([ADR 0045](docs/decisions/0045-roster-redesign.md),
[ADR 0047](docs/decisions/0047-spartan-and-bloom-pause.md),
[ADR 0049](docs/decisions/0049-hex-spider-phasing-ghost.md),
[ADR 0050](docs/decisions/0050-bloom-patient-regrowth.md),
[ADR 0056](docs/decisions/0056-battery-venom-thorns.md)). No rule exists only where two abilities
meet: every ability works the same on any ball.

For example, the Archer and Sniper beat Thorns because they never touch its spikes, and the
Chrono beats the Storm because it rewinds the big strike. Every pair's counter and its reason live
in the counter map (`src/sim/counter-map-*.ts`), checked by `pnpm balance`
([ADR 0010](docs/decisions/0010-counter-map.md), [ADR 0045](docs/decisions/0045-roster-redesign.md));
the game's Ball manual shows them, and [docs/balance-summary.md](docs/balance-summary.md) (generated)
lists each ball's counters with their measured win rates. The levels meet, so every pair is
exactly one of them.

No ball has more than six strong wins or six strong losses, and every ball added after ruleset 22
has at least two of each. Beyond that, each ball aims for two to four strong counters each way, the
two counts within one: a warning rather than a gate, with the balls off it listed in the balance
summary as gaps for future balls ([ADR 0076](docs/decisions/0076-shape-as-a-warning.md),
[ADR 0077](docs/decisions/0077-mirage-jouster-thirst.md)). The even pick, the **Brawler**, beats
nobody and loses only to Thorns.

## A series

Tap **Play** on the home screen to play a series against a bot: Best of 5 in Reveal, its lineups
drafted (both sides pick in turns from one pool, six balls each, a ball one side takes gone for the
other; [ADR 0095](docs/decisions/0095-draft.md)). The **vs Bot** setup has Best of 3, Showdown,
Blind and blind lineups too. In the simplest form, Best of 3 with blind lineups, you pick three
different balls in order (round 1 is your first ball against the bot's first, and so on), and the
first to win two rounds takes the series. A track shows every round at a glance, the winner ringed and the loser dimmed,
and a series left with Back (easy to do by accident on a phone) can be resumed where it was. A
reload, a closed tab or Safari reloading it in the background puts the series back exactly where
it was; a fight under way starts again from its Fight! moment as the same match. The series is kept
on the device, not in the URL, and checked with the same rule as a link before it is put back
([ADR 0042](docs/decisions/0042-reload-safe-series.md)). The
bot's lineup stays hidden; each round reveals both balls as it starts. A
drawn round is replayed on a new seed, up to three times, then settled by sudden death. When the
series ends, the link holds both lineups, the series seed and the ruleset, e.g.
`?mode=bo3&la=frost,quake,venom&lb=sniper,archer,storm&seed=5&v=<ruleset>`, and replays it exactly
([ADR 0017](docs/decisions/0017-best-of-3-series.md)). Before replaying, the page checks the link
with the same rule a server would use: the bot's lineup and picks must be the ones it would
choose, so an edited link opens the lineup instead
([ADR 0022](docs/decisions/0022-ruleset-version-and-verified-series.md)).

There are three sets of rules ([ADR 0019](docs/decisions/0019-draft-formats.md),
[ADR 0021](docs/decisions/0021-reveal-take-turns.md)):

- **Reveal**, the main mode (**Play**): both lineups are revealed, then the sides take turns
  showing first. A seeded coin toss decides who shows first in round 1 and the other side answers;
  in round 2 the other side shows first; round 3 is what is left. It has the most skill of the
  three: good play beats bad play by about 12 points of series chance at every bot level
  ([ADR 0029](docs/decisions/0029-reveal-coin-toss.md), [measurements](docs/reveal-measurements.md),
  [ADR 0046](docs/decisions/0046-reveal-first-home-and-other-modes.md)).
- **Showdown** (vs Bot setup): both lineups are revealed, both sides open round 1 at the same time,
  then the winner shows first and the loser answers.
- **Blind** (vs Bot setup): set your order, then watch. Both orders are set without seeing the
  other lineup, as above; there are no choices after that.

An older `?mode=bo3` link still opens the rules step, where the format and level are chosen.

In Reveal and Showdown, choose how the bot plays (**vs Normal bot ▾** above your lineup; the choice
is remembered): **Easy** picks at random, **Normal** usually
counters, and **Hard** plays the whole series and mixes its choices so it can't be read. The pick
screens never show the bot's move, only how each of your balls stands against each of its balls
([ADR 0035](docs/decisions/0035-bot-levels-and-showdown.md),
[measurements](docs/series-measurements.md)). The link records the rules, the level and every pick
(`fmt=showdown&bot=hard&picks=...`), so these series replay exactly too.

## Running it

Needs Node 24+ and pnpm 11 (`corepack enable` picks up the pinned version).

```bash
pnpm install
pnpm dev
```

Every match is in the URL, e.g. `?a=speedster&b=vampire&seed=42&v=<ruleset>`: share or reload it to
replay the exact same fight. Unknown ball ids fall back to the defaults, and a missing seed gets a
fresh random one. `v` is the ruleset the fight was played under: balance changes bump it, and a
link from another version says so and offers to play under today's rules rather than silently
replaying a different fight
([ADR 0022](docs/decisions/0022-ruleset-version-and-verified-series.md)).

Online play (ADR 0052, live friend matches ADR 0053) runs on staging, and on
the live site while the vs Friend switch is on (ADR 0068). Locally: Docker, then
`pnpm exec supabase start`, `node scripts/local-env.ts > .env`, `pnpm build:online` and
`netlify dev` (http://localhost:8888), which serves the game and the API on one origin.

Three pages exist only under `pnpm dev`: `/styleguide.html` shows every ball design and the
shared UI parts, `/brand.html` draws the icons and the link-preview image with the game's own
renderer, and `/sounds.html` plays every sound and the busiest fights as sound alone.

Two switches in a game URL help on a real phone: `?frames` shows the frame rate, late frames and
the worst gap, and `?smooth=off` turns off the trail balls leave on slow frames, to compare.

The **Speed 1× / 2×** toggle under a match plays everything twice as fast (the fight,
hit-stops and effects alike) without changing the result; your choice is remembered in this
browser. Motion is drawn between simulation ticks, so it stays smooth on 90, 120 and 144 Hz
displays.

| Script                 | What it does                                                                                                |
| ---------------------- | ----------------------------------------------------------------------------------------------------------- |
| `pnpm dev`             | Vite dev server                                                                                             |
| `pnpm build`           | Typecheck and build to `dist/`                                                                              |
| `pnpm build:online`    | The same with online play, for `netlify dev`                                                                |
| `pnpm preview`         | Serve `dist/` with the production security headers, to check the CSP                                        |
| `pnpm test`            | Run the fast tests once (`pnpm test:watch` to watch)                                                        |
| `pnpm test:slow`       | Roster-wide tests that play every matchup (a separate CI job)                                               |
| `pnpm test:browsers`   | Known match results and page flows in Chromium, Firefox, WebKit (own CI job)                                |
| `pnpm test:db`         | The API against a local Supabase (`pnpm exec supabase start` first; needs Docker)                           |
| `pnpm test:online`     | Two phones through live friend matches in Chromium, against `netlify dev`                                   |
| `pnpm golden`          | Record the known match results again after a ruleset bump                                                   |
| `pnpm ruleset:freeze`  | Freeze the new ruleset's sim and results as `rulesets/r<N>/`, after `pnpm golden`                           |
| `pnpm lint`            | ESLint                                                                                                      |
| `pnpm typecheck`       | `tsc -b` across all tsconfig projects                                                                       |
| `pnpm format`          | Prettier (`pnpm format:check` to only check)                                                                |
| `pnpm balance`         | Matchup matrix, ability impact and sensitivity, on all cores (`--ball <id>`)                                |
| `pnpm balance:summary` | A full balance run that also writes each ball's shape to [docs/balance-summary.md](docs/balance-summary.md) |
| `pnpm balance:ci`      | The reduced balance check CI runs: 150 seeds, fails only on a clear miss                                    |
| `pnpm balance:matrix`  | Write the matchup sheet: every pair and every ball's counters as CSV in `docs/`                             |

## Architecture

```
src/
  sim/      pure, deterministic simulation (no DOM, no time, no Math.random)
  sim/index.ts      the sim's public API, what a server imports (ADR 0052)
  render/   draws sim state on a canvas; never changes it
  sim/balls/        one file per ball definition
  sim/abilities/    runs ability hooks and applies the actions they return
  sim/series.ts     series rules (best of 3 or 5), pure so a server can re-run a series
  sim/series-verify.ts   whether a series setup is valid: the browser and a server use it
  sim/ruleset.ts    the ruleset version every link records (bumped with any balance change)
  golden/   known match results, checked in Node and in Chromium, Firefox and WebKit
  sound/    every sound, made in code and read from the arena's ticks (ADR 0064)
  api/      what the browser and the server agree on: requests, views, live timers, fairness checks
  server/   the game server (ADR 0052): sessions, series, live matches, rate limits, its SQL
  flows/    flows through the real page, run in three browser engines (ADR 0025)
  ui/       plain-DOM screens: home, ball grid and detail, setup steps, manual, scoreboard, HUD
  styles/   design tokens (a palette, then roles) and base styles; components' CSS sits beside them
  app/      browser-side helpers: clocks, playback speed, seed, routes, matchup and series links,
            the series saved across a reload
  arena.ts  the match on screen and the requestAnimationFrame loop
  screens/  each screen's wiring: home, quick (Free play), series setup and play, manual, online
  main.ts   wires the screens together
netlify/functions/   one function per API route, each a thin wrapper of src/server
supabase/migrations/ the database, expand only (ADR 0068)
rulesets/            each ruleset's sim, frozen, that verifies its series (ADR 0052)
```

The rules, in brief:

1. **The simulation is pure and deterministic.** `src/sim` cannot touch the DOM, the clock,
   timers or `Math.random`. A separate `tsconfig.sim.json` without the DOM lib and ESLint rules
   enforce this; transcendental `Math` functions are banned too, because they can differ between
   browsers. Every recorded match is checked on every push to come out bit-identical in Node,
   Chromium, Firefox and WebKit
   ([ADR 0023](docs/decisions/0023-known-match-results-across-engines.md)).
2. **Fixed timestep.** The sim runs at exactly 60 ticks per second regardless of frame rate. The
   same balls and seed always produce the same match.
3. **Seeded randomness** comes only from a mulberry32 PRNG whose state is part of the world.
4. **Rendering only reads.** The renderer draws the current state and never writes to it.
5. **Balls are data.** Each ball is a definition file (plain data plus optional hooks) in
   `src/sim/balls/`.
6. **The sim reports, it doesn't listen.** Each tick returns events (collision, damage, heal,
   ability triggered, projectiles, zones, defeat, match end) for effects, sound and replays;
   nothing feeds back in.
7. **Abilities return actions.** Hooks get a read-only view and return plain-data actions
   (damage, heal, change velocity, update own state, fire a projectile, mark a zone); the sim
   applies them in a fixed order.

Why: every decision has a short record in [docs/decisions](docs/decisions/README.md), indexed
with its status and what superseded it; ADR 0001 to 0003 cover the rules above. A one-page map of
the whole system, client to database: [ARCHITECTURE.md](ARCHITECTURE.md). How to set up, test and
ship a change: [CONTRIBUTING.md](CONTRIBUTING.md). Every rule in full: [CLAUDE.md](CLAUDE.md).

Production bundle (28 November 2026, ruleset 24, 32 balls, vs Friend on as production builds it;
the budget it is held to is in `scripts/bundle-budget.ts`):
491.0 kB JS (154.4 kB gzipped), of which the Balls tab's manual (4.1 kB gzipped) is a chunk of its
own; 132.5 kB CSS (22.0 kB gzipped); and the self-hosted font's Latin
subset at 41.34 kB. First version baseline: 5.05 kB JS (2.41 kB gzipped).

## License

All rights reserved. The code is not licensed for reuse, copying or redistribution; see
[LICENSE](LICENSE).
