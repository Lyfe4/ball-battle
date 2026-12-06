# 0094: Online play loads as a chunk of its own

- Status: Accepted (2026-11-28, after launch)
- Date: 2026-11-28
- Builds on: ADR 0052 (online play only in builds with it), ADR 0054 (skeletons, busy buttons),
  ADR 0087 (static content first, nothing jumps, the budget), the 2026-11-28 audit (section 6,
  item 2)

## Context

In an online build (previews, staging, production once vs Friend is on) the page's one script held
every online screen: about 168 kB gzipped, about 36 kB of it online play (`online-mount.ts` and all it
alone imports). A player who never plays a friend downloaded and ran it before the first paint.
The Balls manual had already moved to a chunk asked for as the page starts (`manual-lazy.ts`).

Online play is wider than the manual: eight screens, Play's place on home, the avatar, settings'
Forget me, the inbox and rematch watches, and what the arena asks of a live series each frame.

## Decision

1. **`mountOnline` is a chunk; `lazyOnline` (`online-lazy.ts`) stands in for it.** main.ts holds
   the stand-in in an online build (`offlineMount` stays as it was elsewhere), which asks for the
   chunk as the page starts, so it is nearly always there before any tap and a page that goes
   offline later still has it. Builds without online play hold neither (the import is behind the
   build's own condition, `check-bundle.ts` checks).
2. **An online screen never shows without its code.** `OnlineMount.ready(screen)` is undefined
   when a screen can show now, else a promise; main.ts's `showCurrentRoute` waits on it, keeping the
   screen on show until then, and the last move asked for wins. A cold link to an online screen
   lays out its first paint once the chunk has come (the stage is drawn invisible until then,
   first-paint.ts), and the screen then draws its own skeleton as before. No stand-in skeletons:
   a second skeleton that a real one replaces would move.
3. **What shows from the first frame is drawn by the stand-in as the mount would**: Play's place
   (waiting on a device that has played online, `showPlayRow`), the avatar (passed into the mount)
   and Forget me (settings are made before the chunk comes). The error reports start with the page.
4. **A chunk that fails to load** shows the one failure notice in the screen's place, its own
   header (the Friends tab keeps its tab header) and Try again, which asks again and shows the
   screen (`online-unloaded.ts`); Play stops waiting. When the chunk comes the mount takes over and
   the page is laid out again so it sees the screen on show.
5. **The first script has a budget of its own**: 140 kB gzipped (`bundle-budget.ts`), beside the
   180 kB for all scripts, so online code creeping back into it fails the build.

## Consequences

- The online build's first script: about 168 to 132.4 kB gzipped; the chunk is about 38 kB, and all scripts together grow by about 2 kB (172.4 to 174.3 kB of the 180 kB budget). A build setting folds the build switches into conditions across chunks (`inlineConst`, two passes), or the chunk kept sign-in code an online build without accounts must not hold.
- A cold link to an online screen costs one more request before its first paint (the chunk, asked
  for as soon as the first script runs); a stalled chunk shows the page's own reload line at
  `--boot-safety`, as a stalled first script does.
- A move to an online screen in the moment before the chunk has come keeps the old screen a moment
  longer; no button says so (the chunk is asked for at start, so this is rare).
- Flows on an online build wait for the chunk in `openAs` (`shell-routes-support.ts`).

## Addendum: the Balls manual waits for its code too (2026-12-04)

`shows Balls once, in its place` (`first-paint-flow.ts`) failed now and then in WebKit (1920 x
1080 and 667 x 320, three runs on 3 December): the grid was not among the landmarks when the stage
showed and was a moment later. **The app's**: the manual's chunk (`manual-lazy.ts`) drew the
screen's header at once and its grid when the chunk landed, so the stage could show before its
content; against a dev server WebKit showed the stage before the grid on every load (a Playwright
check, slowed or not). **The test's**, why it was rare: the frame's load event also waits for a
chunk in flight, so the flow, which looked only after it, mostly saw the page long after its first
paint.

- **The manual never shows without its code**, as an online screen: `LazyManual.ready()`, and
  main.ts's `readyFor` gates both the first paint (`afterReady`) and every move (`gateRoutes`) on it
  for Balls. A chunk that fails shows the header alone, as before, and asks again on the next show.
- **The flow watches from the start** (`openFramedNow`, not the load event), and checks that no
  shown manual is busy when the stage shows. A Balls first paint with its chunk slowed by 2.5 s
  (`slow-chunk.ts`, a test-server middleware keyed by a cookie, since the frame can set no header)
  fails on the old code every time and passes on the new.
- **Why a failure "hung" its job**: it didn't. WebKit's "rest" part took 12m43s to 14m49s of its
  15-minute limit on green runs, so a slow runner (with a failure's extra work or not) ran out of
  time and showed as cancelled, with no report. The iPhone and the small phone turned sideways
  moved to the phones part (by measured test time, about 1,700 s each part), and the browser jobs
  have 20 minutes.

## Addendum: the balls' designs are a chunk too (2026-12-06)

The online build's first script was 124.9 of its 125 kB budget, so no visual change fitted. Each
ball's design (`src/render/ball-designs/`, 40 balls) sat in it, about 22 kB gzipped: every ball can
play in home's demo fight, so the designs were taken to be part of the first paint and never split.
They are needed for the first paint, but nothing before it needs them, and a request for them can
run beside the font's.

- **The designs are a chunk asked for as the page starts** (`looks-lazy.ts`, the first thing
  `main.ts` makes). The renderer reads them through `looks.ts` (`designOf`, `ballDesigns`): until
  they come a ball would be a plain disc.
- **Nothing that draws a ball shows before its design.** Every screen draws balls (the arena, home's
  demo, a picker's icons, the draft, the Balls tab, marks and the matchup chart), so `readyFor`
  waits for the designs on every screen (`bothReady`, route-gate.ts): the first paint (the stage
  is invisible until then) and every move. Once they are here nothing waits.
- **No stand-in is seen.** The arena draws again when they land, and so does every icon drawn before
  them (`drawWithDesigns`): both while the stage is still invisible.
- **No fake split.** What the court's effects share with a design (the Hydra's heads, Ra's flare,
  the Vampire's thirst, the Banshee's wail, the Hex's hexagon, the Mirage's wavering circle) moved
  to small files of its own that stay in the first script; the effects that draw a design's own
  shape read it through the design (the Mirage's copy; the Boomerang in flight, `BallDesign.flying`).
  index.html preloads nothing (the bundle check).
- **A failed load** (the network dropped as the page started) shows the one failure notice in every
  screen's place (`#looks-unloaded`, `data-looks="failed"` hides the arena and the HUD's other
  parts), with a tab's header and Try again, which asks again and, once they are here, takes the
  notice away and draws again. The stage is marked `data-looks="coming"` until then, so the
  first-paint flow checks every first paint showed with its designs; with the designs slowed by
  2.5 s (`slow-chunk.ts`) Play and a lineup still show once, whole, and without the wait every
  first paint fails.
- **Sizes:** the online build's first script 124.9 to 103.2 kB (production's 122.7 to 101.0), the
  chunk 22.7 kB, all scripts 227.4 to 228.4 kB (the chunk's wrapping). Budgets: the first script 106
  kB, the scripts 231 kB (`bundle-budget.ts`).

## Addendum: the series' stylesheets load with the series (2026-12-07)

The stylesheets were 27.9 of their 28 kB, all in the one stylesheet index.html loads before the
first paint, so the round pick's and the draft's changes of that night did not fit. The series'
screens (its rules, draft, lineup, round panel and result, src/ui/series/, series-panel.css and the
coach) are drawn only by the series chunk (series-lazy.ts) and online play's chunk, which loads it.

- **Their stylesheets moved out of style.css into src/series.css**, imported by the series chunk
  (screens/series.ts) and by online play's (online-mount.ts), in the same order among themselves.
  The bundler makes it the series chunk's stylesheet, and the import of a chunk waits for its
  stylesheet as for its script, so a series screen, which never shows before its chunk (route-gate.ts),
  never shows before its styles either. index.html links only the first stylesheet.
- **The cascade is the one risk**: series.css now comes after everything left in style.css, where
  before it came before the settings, the online parts, the tips, the tab bar and the frame. Every
  rendered element's computed style was compared before and after the move on each stop of a Best
  of 5 against the bot (its rules, the draft as it starts and with a ball chosen, each round pick:
  answer, show first and Showdown's opener, the ready moment, a fight and the result; with tips on,
  the draft's coach) at 390 x 664, 812 x 375, 1280 x 800 and 1920 x 1080: no difference but a health
  bar's ghost caught at another moment of its slide. The online stylesheets share no part with the
  series' at the same specificity.
- **Sizes:** the stylesheet index.html loads 25.2 to 18.3 kB gzipped; all stylesheets 27.9 to 28.9
  kB (the series' rules gzip less well apart). The budget (bundle-budget.ts) holds both: the first
  stylesheet 19.5 kB, all of them 30 kB.
- Component tests that draw series parts with style.css import series.css too, as does the
  styleguide.
