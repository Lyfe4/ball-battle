# 0100: Reading hits and misses

- Status: Accepted (2026-12-03)
- Date: 2026-12-03
- Builds on: ADR 0007 (battle feel), ADR 0036 (teaching in the arena), ADR 0063 (frame pacing and
  drawing cost), ADR 0077 (the Jouster's ×3)
- Amends: ADR 0007 §3 (a bump's impact dots become a burst by how head-on it was)

## Context

A newcomer's first feedback (three hours on ruleset 24) asked two things the fights never showed.
**How head-on a bump was**: damage is `bump × clamp(directness, 0.25, 1)`, so one Brawler bump
deals 7 or 26 and looks the same; the damage event already carries `multiplier`. **Whether a shot
or a strike missed**: a missed arrow, spear or Sniper shot vanished at the wall, and the Storm's
strike drew the same white flash over its circle on a hit and on a miss (it lands about one in
ten, 94% of those off a wall). Measured in the feedback report (35,700 headless matches); the aim
rules themselves are deliberate (ADR 0005, 0006, 0057) and stay.

## Decision

Looks only: no sim change, no ruleset bump, the golden results unchanged. Everything reads sim
events and the world a tick before (rule 4), on effect time (ADR 0007), and holds still or fades
with reduced motion.

- **A bump's burst says how head-on it was** (`hit-marks.ts`, `draw-hit-marks.ts`), from its
  damage event's `multiplier`: under 0.5 a glance scuffs two short streaks; under 0.9 an angled
  hit throws two sparks each side along the contact plane; from 0.9 a head-on hit is a star of
  three a side with a ring. One burst per ball hit, nudged into it, so one bump that deals 26 one
  way and 7 back shows both. They replace ADR 0007's dots for bumps (shots and bites keep them),
  170 to 260 ms, at most 16 alive. Strokes are 9 to 11 world units, thicker than the report's
  mockup, so they read at about 0.37 px a unit on a phone. Reduced motion: drawn where they
  start, fading, nothing grows. A Jouster's lance keeps its own splinters and ×3 (ADR 0077) and
  gets no burst.
- **"Direct!" over a head-on bump: built, off.** Only with `?direct` in the address (read once
  when the arena is made, `direct-stickers.ts`), to compare on staging before choosing it. One per
  bump, never beside a Jouster's ×3 (one label per hit), drawn over the health bars and kept on
  the court. Reduced motion: it fades in and out, no pop or rise. A word, not a number, so ADR
  0007's "no floating damage numbers" stands.
- **A one-time head-on tip** (ADR 0036): the first bump a device sees at 0.9 or more for 20 or more
  (never a lance) shows the arena tip on the ball that was hit (`tipOn` 'struck'), titled
  "Head-on", over "A bump does full damage dead on, down to a quarter at a glance." (the
  manual's Words say the same: one `HEAD_ON_SENTENCE` in `src/ui/terms.ts`, ADR 0101). Taken once under its own key, `headOn`, in the hints seen; off
  with Ability hints; given back if it never showed, like a ball's hint.
- **A shot that ends on a wall leaves a puff** (three soft circles) and two chips in its owner's
  colour, 420 ms, from `projectileExpired` with `wall` and the shot's place a tick before. Silent:
  walls stay silent (ADR 0070) and no sound was asked for.
- **The Sniper's laser stays a beat** after its shot: the locked line (already drawn to the wall)
  held for 600 ms, fading and thinning, under the balls. A miss reads as "the line was right there".
- **The Storm's miss strikes empty ground**: a scorch where it landed, a thin bolt and the circle's
  edge fading, with no flash over the circle; a hit keeps today's flash and bolt (and its
  hit-stop). From `zoneStruck`'s `hitIds`. **Its landing reads**: for the circle's last 0.3 s (18
  ticks) twelve white marks round its edge tick inward to the strike; with reduced motion they
  hold their length and fade in. Only the Storm's lightning circle (the default strike style);
  the Quake's, Bomber's, Hunter's and Inferno's zones draw as before.

## Measured

- Drawing cost (ADR 0063): `frame-pacing.touch.browser.test.ts` passes (work p95 under half a
  60 Hz beat). A frame drawing every mark at once (16 bursts, 12 puffs, a "Direct!" and a trace)
  costs 0.95 ms against 0.54 ms with none, on the phone court (343 px at 2×, Chromium, CPU slowed
  6×, 300 frames each): 0.4 ms in the worst case, a fortieth of a 60 Hz beat. A real fight has a
  few marks at a time.
- Busy fights stay bounded: `hit-marks.test.ts` plays whole matches (Sniper and Speedster, Archer
  and Spartan, Brawler and Berserker) and checks the lists never pass their caps.

## Consequences

- A bump no longer throws dots; its burst is the one picture of it. The squash and hit-stop are
  unchanged.
- `?direct` is a comparison switch: once the owner chooses, either it becomes the default (and
  the switch goes) or the sticker is removed.
- Not done here: the Hunter's ×2 mark on slow prey (the report's follow-up), and a mark naming
  each shooter's aim rule (the report's 5B).

## Addendum: the Sniper's scope shows its reload and its lock (2026-12-03)

The same feedback ranked the Sniper fourth among the early balls whose look hid their state (ADR
0071's rule): its 1.75 s reload showed nothing, and its lock was a red centre dot about 1.5 px
across on a phone. Kept here rather than in a new record in the 0071/0072 series, since it
belongs to the same batch and reads the same way: state only, no sim change.

- **The scope ring is the reload**: faint all round, it fills clockwise from the top over the
  cooldown (`COOLDOWN_TICKS`, read from `nextChargeTick`), full while it waits for a target.
- **On a lock** the whole crosshair turns laser red and heavier (1.25×), the centre dot grows, and
  the arms close in on it over the 0.2 s lock. That reads at phone size, where the dot alone
  didn't.
- **A muzzle flash**: a white four-point star over the centre for 8 ticks after the shot, read
  from the state (the shot left `COOLDOWN_TICKS` before the next charge), fading.
- **Reduced motion**: the arms hold half-closed through a lock; the flash fades and never grows.
  The ring's fill is state, not wavering, so it shows either way.
- `sniperLookOf` (`ball-designs/sniper.ts`) reads all three, tested; the style guide shows each
  state large and at phone size, with and without reduced motion (tiles take `still`).

## Addendum: the Inferno burns like fire (2026-12-03)

The same feedback said the Inferno's icon read as a drop (like the Venom's) and its patches as flat
orange discs, not fire. Kept here as an addendum too: looks only, from state, no sim change.

- **A flame**: the mark is three tongues rising from a round base, the tallest leaning a little
  left and flickering in steps of the tick, in the dark accent. Every icon is drawn from the
  design (the picker, the manual, the draft, the series bar), so the flame is the icon everywhere.
- **The heart swells toward each drop**: its pale heart grows from half size to full over the 26
  ticks between patches (`dropBuild`, read from the tick, as the sim drops on `tick % 26`) and
  starts small again as one drops.
- **Patches look like fire** (`fire-patches.ts`): an ember while the patch catches, then a scorched
  blot with a ragged edge, a warm floor, five flame tongues and a thin rim at the zone's exact
  radius. The tongues burn lower and the patch fades as it ends; they are taller just after each
  burn. Nothing leaves the sim's circle: `tonguesOf` (`fire-tongues.ts`) keeps every tip inside it,
  tested at every tick of a patch's life. Seeded by the zone's id, so a replay draws the same fire.
- **Reduced motion**: no flicker; the heart holds its middle size; the patches only burn lower and
  fade.
- **Measured**: six patches at once cost 0.86 ms a frame against 0.46 ms with none (the phone
  court, 343 px at 2×, Chromium, CPU slowed 6×, 300 frames each), about 0.4 ms;
  `frame-pacing.touch.browser.test.ts` passes. The style guide shows the flame's states and the
  patches through their life over their dashed circles, large and at phone size.

## Addendum: the Quake's shockwave gathers and heaves (2026-12-03)

The same feedback found the Quake's 0.2 s charge hard to see (the shared filling disc, grey on the
dark floor) and its moment a thin pale ring. Of the two looks mocked up, the owner approved Quake
B: rings gather toward the centre while it charges, then the ground heaves outward and the ball
jolts. Looks only, from state, no sim change; the sound is unchanged.

- **The charge** (`drawQuakeCharge`, `quake-shockwave.ts`): over the zone's faint area and pulsing
  outline (kept, so the circle it will catch reads), three pale stone rings start at 1, 0.7 and 0.4
  of its radius and shrink together to its centre, reaching it on the strike, brightening from 0.3
  to 0.9 (`quakeRingsOf`, `zone-geometry.ts`, read from the zone's spawn and strike ticks). They
  replace the filling disc for the Quake only (its design's `strike: 'shockwave'`).
- **The strike** (`drawHeave`): a band of dust under a bright crest sweeps from 0.35 of the radius
  out to its edge over the strike's 350 ms, fading. Nothing leaves the zone's circle; the style
  guide draws the real circle dashed over every state. The mockup's clods of earth along the band
  were left out (bytes, below).
- **The ball jolts** (`quakeJoltOf`, `ball-designs/quake.ts`): its strata and fault shake down and
  right and back, dying away over 10 ticks from each strike, inside its own circle. Read from the
  state alone: the Quake is ready again on the tick its shockwave strikes (both 12 ticks after the
  bounce), so `readyTick` is the strike's tick; a test plays a whole match and checks every strike
  jolts its Quake that tick.
- **Reduced motion**: the rings hold at 1, 0.66 and 0.33 and only brighten; the heave sits at the
  zone's edge and fades; the ball never shakes.
- **Measured**: a Quake has at most one charge and two heaves at once. That frame costs 5.9 ms
  against 4.5 ms with today's look and 2.8 ms with no zone (the phone court, 343 px at 2×,
  Chromium, CPU slowed 6×, 300 frames each, the canvas read back each frame), about 1.4 ms slowed
  or 0.25 ms on a normal machine; the jolt costs nothing measurable. The band is one wide stroke,
  not a filled ring, which was a fifth dearer. `frame-pacing.touch.browser.test.ts` passes.
- **Bytes**: the first script was 0.3 kB from its budget, and the look took about 0.5 kB. Found
  without raising a budget: Vite's modulepreload polyfill is off (`build.modulePreload`), about
  0.4 kB: every browser the es2023 target reaches preloads modules itself except Safari 16, where
  it only hurried a chunk's imports. Four unused theme tokens went too (`flareRing`, `flareTicks`,
  `hydraBody`, `trapWidth`), and the Quake's sizes are constants beside its drawing, which the
  minifier inlines. The online build's first script 136.8 of 137 kB, its scripts 205.4 of 207 kB.
- The style guide shows the jolt (and none with reduced motion) as tiles, and a section of charges
  at 25, 50 and 90% and heaves at 90, 50 and 20% strength, large and at phone size, moving and still.

## Addendum: hit effects v3 (2026-12-03)

The owner approved a third look for hits (`proposals-design2`, its prototype `hits3.ts`), with
four fixes. It replaces this ADR's per-angle bursts. Looks only: no sim change, no ruleset bump.

- **Every hit says how much it dealt** (`hits.ts`), by its damage event's amount: light under 10,
  solid 10 to 19, heavy from 20 (`tierOf`). The ball hit flashes white, brighter and longer the
  bigger the hit (110, 170 and 260 ms, holding a third before it fades); its health bar's lost
  chunk shows white and pales as it drains (`ghostAlphaOf`); sparks fly in the **hitter's**
  colour on a dark edge, 3, 5 and 8 of them (`draw-hits.ts`, two strokes a hit however many). A
  heavy hit pauses a little longer the harder it is (60 to 95 ms, `hitStopOf`; a knockout keeps
  its own) and throws a soft white ring round the ball.
- **A bump squashes the ball from the side it was hit, anchored where they touched** (fix a):
  the side that touched stays put and the far side gives, so the balls still look touching at the
  hit (`hitSquash` moves the centre by the squash, `withBallTransform`). A test checks the touching
  side stays a radius from the centre all through the spring.
- **Head-on bumps** (directness 0.9 or more, fix b) get the ring and a slightly stronger, longer
  flash on the ball hit, whatever their tier; when both balls hit each other head-on, both get
  them, and one short bright flash marks where they met (130 ms).
- **Shots and bites read like bumps** (fix c; their sparks now leave the far side, addendum of
  2026-12-04): their sparks leave from the exact point the shot
  struck (`projectileHit`'s `point`), flying back the way the shot came (its velocity a tick
  before), in the shooter's colour, by the same three levels; a bite's fly straight out of the
  ball. The amber rays for shots are gone (a minion shot or struck down keeps its crunch). A test
  plays whole Archer and Sniper matches and checks every shot's sparks start at its hit point.
- **Area hits** (the Storm's strike, bombs, fire, a wail) flash and take their chunk only: no
  direction, so no squash, sparks or ring. A Jouster's lance keeps its own splinters and ×3, with
  no sparks or ring of its own.
- **Removed** (fix d): the scuff, angled sparks and head-on star, "Direct!" and `?direct`
  (`direct-stickers.ts`), and ADR 0007's impact dots for bumps. **Kept**: the silent wall puff,
  the Sniper's trace, the Storm's miss scorch and edge ticks, the ×3, the one-time Head-on tip.
- **Reduced motion**: the flash and the bar's chunk fade as usual; no squash; sparks sit a little
  out from where they start and fade, rings hold their size, nothing flies.
- **Busy fights stay bounded**: at most 8 hits' sparks, 6 rings and 6 meeting flashes alive,
  oldest first (`hit-tracker.ts`); a Hydra and a Slime's halves are checked in
  `effects-feel.test.ts`.
- **Readable on every ball**: a spark is the hitter's colour inside a dark edge, so it keeps 3:1
  against the floor (every ball's colour does, `arena-contrast.test.ts`) and against any ball it
  crosses.
- **A ball pinned on a wall** would throw a bump's sparks off its far side into the wall, out of
  sight (the prototype did). They start mirrored back onto the court and, within 120 units of a
  wall, glance along it instead (`keptOnCourt`).
- **Measured**: a frame drawing every hit at once (8 hits' sparks, 6 rings, 6 meeting flashes,
  both balls flashing and squashed, both bars' chunks) costs 6.9 ms against 2.4 ms with none, on
  the phone court (343 px at 2×, Chromium, CPU slowed 6×, 300 frames each, the canvas read back
  each frame): about 0.75 ms unslowed in the worst case; a real fight has one or two at a time.
  The sparks are nearly all of it, so they have square ends (round ones cost half as much again
  and don't show at a spark's size) and at most 8 alive. `frame-pacing.touch.browser.test.ts`
  passes.

## Addendum: the Inferno, layered (2026-12-03)

The owner chose the Inferno's look from two options (`proposals-design2`): option A's ball with
option B's patches. Looks only.

- **The ball** (`ball-designs/inferno.ts`): a warm glow inside its edge, three layers of flame
  (ember red, orange, amber; `fireEmber`, `fireOrange`, `fireAmber`), each a tall middle tongue
  and two leaning out, round a white-hot core, with three embers rising off the tips. The flames
  flicker; the inner layer and the core swell toward each patch it drops (`dropBuild`) and shrink
  back as one drops. At phone size, no embers. Its icon everywhere (home, the manual, picks,
  bars) is the same design.
- **The patches** (`fire-patches.ts`, `fire-tongues.ts`): a scorched blot with a ragged edge
  filling the zone's circle, a bed of coals (orange round an amber heart) brighter just after
  each burn, and a ring of nine layered flames standing just inside the edge, back ones behind,
  lower and fainter as it burns out. The thin rim at the reach went: the blot's edge is it. One
  flame shape for both (`fire-shapes.ts`).
- **Inside the circle**: `fire-tongues.test.ts` checks every flame, tip (with its lean) and base
  (its widest and lowest), stays inside its zone's circle at every tick of its life, moving and
  still; it fails with the ring moved out to 0.9 of the radius.
- **Reduced motion**: the flames stand at their middle height, the core keeps its middle size, no
  embers rise; the patches' flames only burn lower and fade.
- **Measured**: six burning patches at once cost 6.0 ms against 4.2 ms before (the phone court at
  2×, Chromium, CPU slowed 6×, 300 frames each), about 0.3 ms unslowed.
  `frame-pacing.touch.browser.test.ts` passes. The online build's scripts grew 0.1 kB.

## Addendum: the Boomerang, painted (2026-12-03)

The owner chose option B's shape (`proposals-design2`), recoloured to its turquoise ball. Looks
only.

- **The shape** (`ball-designs/boomerang.ts`): a hooked boomerang, one long arm and one short,
  thick at the elbow and tapering to round tips, on a dark edge (`boomerangEdge`), with cream bands
  (`boomerangBand`) across each arm near its tip: two a tip at full size, one at phone size, where
  the edge is heavier. The prototype's wood browns became teal (`boomerangWood`), and its dot at
  the elbow went.
- **Three states**: in hand, the boomerang; thrown, an empty hand, its dashed outline at 0.6; in
  flight, the same boomerang spinning a full turn every 10 ticks with two faint copies a little
  back in its spin. In flight it is a brighter teal (`boomerangFlying`): the darker one read on its
  ball but was lost on the floor (the first recording). Its icon everywhere is the same design.
- **Reduced motion**: no spin copies (it still turns, as it did, from the tick).

## Addendum: the Storm, a thunderhead (2026-12-03)

The owner chose option A (`proposals-design2`). Looks only.

- **The ball** (`ball-designs/storm.ts`): a thunderhead of puffs, a back row and a front row, that
  darkens from pale to slate as its next strike charges (over its 105-tick cooldown,
  `stormLook`), pale sparks crackling inside it, up to five (two at phone size, thicker), jumping
  every 3 ticks; its yellow bolt fades in under it over the last 15% of the charge; and as it calls
  a strike the whole cloud flashes white for 12 ticks, the bolt bright. It replaces the flat cloud
  whose bolt brightened and flickered (`stormFlicker` and its tokens are gone). Its icon everywhere
  is the same design.
- **Reduced motion**: the sparks hold their places (their number still grows with the charge); the
  darkening and the call's flash only fade.
- Its circle on the court, the strike, the miss scorch and the landing ticks are unchanged.

## Addendum: a shot's sparks leave the far side, like a bump's (2026-12-04)

Hit effects v3 threw a bump's sparks out of the far side of the ball it hit, away from the hitter,
but a shot's back out of the near side, where it went in (fix c above). The owner asked for one
rule: whatever hit the ball, its sparks burst out of the side away from it. Looks only: no sim
change, no ruleset bump.

- **A shot's sparks** (arrows, Sniper shots, boomerangs, spears, and every shot at a Balloon)
  start where the shot's line of travel leaves the ball and fly on along it, in the shooter's
  colour (`throughBall`, `spark-start.ts`). The line runs from where the shot was a tick before to
  the point it struck (its velocity if it had not moved); the ball's centre at that moment is
  where it was a tick before, moved on by its velocity as far into the tick as the shot had come,
  as the sim sweeps them. Every origin is on the line however that estimate errs; a shot that
  only grazes the ball with its own edge starts where its line passes closest to the centre.
- **A bite** (a Necromancer's skull, any minion) does the same along the minion's line of travel.
- **A bump's** sparks were already on the line through both centres (the contact point and its
  normal lie on it), 0.9 of a radius past the centre; unchanged, now checked.
- **Checked** in `spark-start.test.ts`, through whole matches (Archer, Sniper, Spartan, Boomerang,
  a Sniper at a Balloon, a Necromancer; a Brawler against a Berserker for bumps): every shot's and
  bite's spark origin is within a pixel of the phone court (343 px across) of its line of travel
  and past the ball's centre, no further out than its edge; every bump's is within a pixel of the
  line through both centres, except where a wall mirrors it back on purpose (`keptOnCourt`). The
  shot check fails on the near-side origins it replaces.
- Near a wall a shot's sparks glance along it like a bump's (`keptOnCourt`).
- **Reduced motion**: unchanged; the sparks sit a little out from where they now start and fade.
