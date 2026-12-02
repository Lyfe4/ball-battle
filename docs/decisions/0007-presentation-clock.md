# 0007: Presentation clock and battle feel

- Status: Accepted
- Date: 2026-11-04
- Amended by: ADR 0036 (teaching in the arena), ADR 0063 (smooth fights at any frame rate, and live
  fights that catch up gently), ADR 0100 (a bump's burst by how head-on it was, in place of its dots)

## Context

Matches were correct but flat: every hit looked the same, the match started the instant the page
loaded, and a knockout simply stopped the picture and printed the result. Fighting games solve
this with hit-stop (a few frozen frames on a heavy hit), screen shake, squash and stretch, and a
slowed-down finish. Those all play with time, and time is exactly what ADR 0001 keeps away from
the simulation: the sim advances in whole ticks of exactly `DT`, and the same seed must replay the
same match bit for bit.

So the question is where time can bend without the match bending with it.

## Decision

### 1. A pure presentation clock between real time and the fixed step

`src/app/presentation-clock.ts` decides how much **sim time** and **effect time** a frame of real
time is worth. It spends each frame's real time on phases in order:

| Phase    | Sim time     | Effect time  | Used for                                  |
| -------- | ------------ | ------------ | ----------------------------------------- |
| Intro    | 0            | real         | balls pop in; the first tick waits        |
| Hit-stop | 0            | 0            | a heavy hit or a knockout freezes briefly |
| Slow-mo  | real × scale | real × scale | the knockout sequence                     |
| Normal   | real         | real         |                                           |

Sim time feeds the existing fixed-step accumulator (`advanceClock`), which turns it into whole
ticks. The clock only changes **when** ticks run, never which ticks run or what they compute: the
tick sequence is identical to a headless run. It is a plain-data value with pure functions, like
the fixed-step clock, and both are clamped the same way after a stalled frame.

### 2. A pure frame driver

`advanceFrame` in `src/app/playback.ts` combines the two clocks with `step`: it runs the ticks
the frame is worth, and after each one asks the renderer what the tick should feel like (a
hit-stop, slow-mo). A tick that asks for a hit-stop ends the frame there; the time of the ticks
it skipped stays in the accumulator, so they run after the stop instead of being lost. `main.ts`
only wires it to `requestAnimationFrame`.

A test plays whole matches through `advanceFrame` with irregular frame times (1-70 ms with
400 ms stalls), a hit-stop on every damage tick and repeated slow-mo, and checks that every world
and event matches a headless run exactly.

### 3. Effects run on effect time

Render effects (`src/render/effects.ts`) take effect time instead of real time, so a flash
freezes during a hit-stop and the knockout's shards slow down with the slow-mo. Everything is
driven by sim events and stays in the render layer (ADR 0001 rule 4); nothing is added to
`WorldState`.

- **Hit-stop** on heavy hits: 26+ damage to one ball in one tick (a near head-on Brawler hit, a
  lightning strike, a Speedster's hit with a big stack bonus), 45-80 ms by strength; 110 ms on a
  knockout. Measured over 100 seeds per matchup, under a third of non-knockout hits are heavy in
  any matchup, and none in Archer or Vampire mirrors.
- **Screen shake** on knockouts only, at most 7 world units, decaying over 240 ms. Shaking on
  big hits as well fired on up to 44% of hits in a Storm mirror and read as busy.
- **Squash and stretch** along the hit normal on contact hits (up to 14%) and on wall bounces
  (6%), recovering in 150 ms. Wall bounces are read from consecutive worlds, since the sim only
  tells abilities about them.
- **Health ghost**: the part of a health bar just lost stays visible for 300 ms, then drains
  over 450 ms, on the canvas bars and the HUD.
- **Impact particles**: 2-6 dots per contact or arrow hit, by strength, capped at 40 alive.
- **Knockout sequence**: hit-stop, then 500 ms of real time at 0.35 speed, the loser breaks into
  seven wedges, the winner's ring pulses twice, and the result text appears 950 ms of effect
  time after the knockout. A time-limit result appears at once.
- **Intro**: 1.1 s; each ball pops in (the second 160 ms after the first), then a short hold
  before the first tick.
- No floating damage numbers. The strike bolt's `shadowBlur` glow is gone (it was the only
  shadow in the renderer, and canvas shadows are expensive to draw).

Random-looking effects (particles, shards) are seeded from sim facts (tick, ball id) and shake
from effect time, so a replay looks the same. Timings, sizes and colours are in `theme.ts`.

### 4. Reduced motion

With `prefers-reduced-motion: reduce` there is no shake, squash, particles, slow-mo or
breaking apart (a defeated ball fades as before), the intro fades the balls in at full size,
and the winner's ring is steady and fades once. Hit-stops stay: a pause is not movement. The
setting is read live, so changing it mid-match takes effect at once.

## Consequences

- Positive: hits read by weight, the match has a start and an end, and the determinism guarantee
  is untouched: `src/sim` is unchanged and `pnpm balance` output is byte-identical (timing line
  aside).
- Negative: a match takes a little longer to watch (about 1.1 s intro, about 1.5 s knockout
  sequence, a few hit-stops). Wall time no longer equals sim time while a match plays, so
  anything that wants "seconds of match" must read ticks, not the clock.
- Effects keep their own small amount of state (per ball and per burst); every list is bounded
  and tested over whole matches.

## Addendum: decisions made while building it (2026-11-04)

Recorded here when the autorun report that first listed them was retired.

- **Thresholds were measured, not guessed.** Hit-stop at 24 damage fired on 51% of
  non-knockout hit ticks in a Brawler mirror, so it is 26 (Brawler mirror 22%, Storm mirror 32%,
  Archer and Vampire mirrors 0%, over 100 seeds per matchup). Shake on big hits as well fired on
  32-44% of hits in Storm matchups, so **shake is knockouts only**; confirmed after review.
- **Hit-stops stay under reduced motion** (a pause is not movement), as does the health ghost's
  drain; confirmed after review.
- **Impacts are summed per ball per tick**, so a Speedster's hit plus its stack bonus is one
  impact.
- **Slow-mo scales sim time as well as effect time.** It only runs after a knockout ends the
  match, so this changes nothing visible today; the replay test shows it is safe either way.
- **A knocked-out ball is not drawn after it breaks apart** (it used to stay at 25% opacity). With
  reduced motion it fades to 25% as before.
- **The HUD's health ghost is a CSS transition** on real time, so unlike the canvas bars it does
  not freeze during a hit-stop.
- **Particles only for contact and arrow hits**; lightning already has its flash and bolt.
- The reduced-heal ring and shocked indicator (ADR 0009) follow the same style: flat, one colour,
  in effect time.

## Addendum: interpolation and playback speed (2026-11-05)

- **Interpolation.** Measured at about 90 Hz, 27% of frames ran no tick and repeated the last
  picture, so ticks were held for one or two frames unevenly (judder; worse at 144 and 165 Hz).
  The renderer now draws `interpolateWorld(previous, world, alpha)` (`src/render/interpolate.ts`):
  ball and projectile positions blended between the last two ticks by the banked share of the
  next tick (`interpolationAlpha`), everything else from the latest tick. `Playback.previous` is
  the world before the latest tick and starts equal to the first world, so a new match, Replay or
  New match never smears. A finished match and a hit-stop draw the latest tick exactly. This
  resolves the "rendering shows the latest tick" consequence in ADR 0001.
- **Playback speed.** A 1× / 2× toggle scales each frame's real time before the presentation
  clock (`src/app/speed.ts`), so ticks, intro, hit-stops, slow-mo and effects all run at the same
  multiple, and the tick sequence is unchanged (the playback replay test runs at 2× too). Remembered
  per viewer in `localStorage`, behind try/catch; not part of the URL.
- **Choices made while building it** (from the retired run report): the speed toggle sits under
  the HUD status, always visible, so it can change mid-match (there is no settings menu yet); a
  shared link replays at the viewer's own speed rather than carrying `?speed=2`; the HUD's health
  ghost is a CSS transition on real time, so at 2× it trails the canvas bars slightly (left as
  is); a projectile that ended this tick is not drawn for the remaining fraction of a tick, since
  the spark marks its hit.
- **Measured refresh rates.** With the 60 Hz fixed step, the share of frames that repeat a
  position is 0% at 60 Hz, 20% at 75, 33% at 90, 50% at 120, 58% at 144, 64% at 165 and 75% at
  240; at 75, 90, 144 and 165 Hz ticks were held for an uneven number of frames, which is the
  judder interpolation removed. After it, 4 of 300 frames at about 90 Hz repeated (the hit-stops).
- **Still not comfortable to watch, honestly.** Interpolation removed the renderer's judder; what
  remains is the speed itself (a ball crosses the arena in about 1.3 s and a hit lands about once
  a second). Two proposals, not built: a faint motion trail (two or three ghost discs 1-3 ticks
  back, 10-20% opacity, off under reduced motion), and a "slower balls, harder hits" retune
  (cruise speeds × 0.75 with damage raised to keep the median near 18 s). The retune is a sim and
  balance change: every seed replays differently, speed-dependent counters (the Speedster
  outrunning the Storm and the Sniper, the Quake's warning, the Frost's slow) change shape, and
  fewer, larger hits steepen the ±5% sensitivity (ADR 0004). It would need its own ADR.

## Addendum (2026-11-30): a finishing ability plays out before the knockout

**Seen:** a knockout froze the court on the tick of the last hit. A finished match never steps
again (rule 8), and the effects drawn from sim state read `world.tick`, so they stopped on their
first frame: Ra's charge showed but never the flare, and the Banshee's victim dropped with no wail
to see. Effects drawn on effect time (strikes, sparks, shards) were not cut off; they only paused
in the hit-stop.

**Decided (presentation only, no change to the sim, a result or a ruleset):**

- **A lead before the knockout's moment** (`src/render/finish.ts`). When the hit that knocks a ball
  out comes from a ring sweeping out from its owner after the sim has already dealt it (the
  Banshee's wail, Ra's flare: `SWEEPS`, read from the drawing's own radius functions), the
  presentation clock plays a new first phase, the lead, at normal speed: the ring travels until
  it reaches the ball's edge (at most `MAX_LEAD_TICKS`, 18 ticks, 300 ms: the wail sweeps out in 11 ticks;
  at the cap the flare has 94% of its reach, so a ball at the very edge of it waits no longer),
  the ball still standing on its health before the hit. Then the tick's effects and its
  knockout sound are applied (`finish-play.ts`, `arena-ticks.ts`), and the hit-stop, shards,
  slow-mo and result play exactly as before. With reduced motion the rings show at full reach
  at once, so there is no lead.
- **The court runs on.** After any knockout the finished world is drawn on a tick that keeps
  counting with effect time (held in the hit-stop, slowed in the slow-mo) for `RUN_TICKS` (50,
  the longest finishing effect drawn from sim state, Ra's scorch), then holds still. Positions
  never move: only the effects drawn from the tick do.
- **Every ball is named.** `finish.slow.test.ts` sorts the roster: `ring` (the Banshee, Ra),
  `seen` (the hit lands where it is drawn: shots, minions, strikes, bursts and hooks on contact),
  `none` (it finishes by bumps). It finds a real knockout by each ball's ability, draws it through
  a recording canvas and checks the ring has reached the ball at the knockout's moment and not
  before, that reduced motion needs no lead, and that the court runs on and draws throughout. A
  new ball fails it until named.
- **The live watch** (`live-watch.test.ts`) plays the lead too: a live fight's presentation is at
  most 300 ms longer, inside `attemptWatchMs`. Replays use the same arena; "How it was won" is
  told from events, unchanged.
