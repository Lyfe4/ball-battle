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
