# 0096: Ra, Poseidon and the Hydra (ruleset 25)

- Status: Accepted
- Date: 2026-11-29
- Accepts: ADR 0091's addendum of 2026-11-28 (the Speedster's speed per stack, 0.12 → 0.13)
- Builds on: ADR 0003 (abilities are hooks; seeded randomness), ADR 0010 and 0015 (counters from
  mechanics), ADR 0036 (teaching in the arena), ADR 0045 (no interaction rules), ADR 0064 (each
  ball's own sounds), ADR 0071 and 0072 (a look shows its ability and where it is up to), ADR 0073
  (three levels, one rule), ADR 0076 (the shape as a warning), ADR 0091 (the last batch)
- Proposal: `proposals-balls3/PROPOSAL.md` and its review page (never merged: kept out of the
  repository with its videos); accepted by the owner after three rounds of looks

## Context

Ruleset 24 left the Frost needing a strong loss it had no room for elsewhere, the Speedster and the
Boomerang at six strong losses, and a brief for three mythic balls: Ra, the sun god (two versions,
Eclipse and Solar Flare, to be compared), Poseidon and the Hydra. ADR 0091's addendum had already
proposed the Speedster's boost to ship with the next batch, so this batch and that boost are one
ruleset.

## Decision

### 1. The balls

| Ball     | Colour                 | Health | Bump | Speed | Ability                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------- | ---------------------- | -----: | ---: | ----: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ra       | amber `#f59e0b`        |     57 |   24 |   760 | **Solar Flare.** Left unhurt for 5.5 s (330 ticks) it flares: every enemy ball whose edge is within 500 of its edge takes 38 (under the Storm's 42) and is turned straight away from it. Any hit it takes, bump, shot or poison, starts the charge again. Each start comes up to half a second late, drawn from the match's seed, so two Ras never flare together (the mirror drew 25-32% without it, 3.8% with it). |
| Poseidon | royal blue `#3b6fd8`   |     61 |    7 |   760 | **Wave.** From 1.5 s, then every 3 s, a wave sweeps the court in 0.6 s from the wall behind it toward its nearest enemy. An enemy in it (150 deep) is turned toward the far wall every tick (a `steer` of 0.35, a heavier ball less: the square root of its lightness by width), and one that hits that wall within 2 s crashes for 14 (under the Battery's 15, which it would store). A phased ball isn't carried.  |
| Hydra    | teal-emerald `#147a62` |     71 |   20 |   760 | **Heads.** Every hit it takes of 10 or more at once grows a head, up to four more (five in all): each adds 5 to its bump (`contactDamageOf`) and takes 3% of its speed (`cruiseSpeed`). Small hits grow nothing.                                                                                                                                                                                                     |

One-liners: "Left unhurt it charges, then flares, burning and throwing back all around it.", "Its
waves sweep the court and dash its enemies against the wall." and "Every big hit it takes grows a
head: a harder bite, a little slower." Each has a "How it works" from its constants and an arena
hint ("Solar Flare" on itself, "Wave" on the ball struck, "Heads" on itself).

**Ra: the Solar Flare, not the Eclipse.** Both were built and measured. The Eclipse (every 6 s a 2 s
eclipse: the court dims, aimed attacks go where Ra was, its enemy drifts, Ra hits harder) looked
striking and played badly: as specified its row was flat (46.2%, no strong wins, the Frost beating
it 65%); with Ra also turning toward its enemy in the dark it was a burst ball (a point of bump
moved it ten points, median fights under 12 s) whose prey were the balls with no room (the
Boomerang at six losses, the Kraken and Bloom at five), and it never beat the Frost (35-45%). The
Flare's one rule gives its counters: keep hitting it, even lightly, or it goes off.

**Poseidon** is the earlier screening's prototype (`proto/ball-poseidon`), with its weight rule
softened (the square root, so the grown Titan is a counter at 71.4% rather than 88%). The brief's
trident thrust was tried (a lunge with a harder bump handed the Quake and Jouster 83-84% against
it) and a pinning trident (a bump harder near a wall; flat, since every carried ball reaches a
wall); its trident is in its look. **The Hydra** is new.

**Roster order.** Each joins the balls it fights like: Ra after the Inferno (the balls that burn
round themselves), the Hydra after the Slime (balls that change as they take hits), Poseidon after
the Kraken (court control). The order is part of the ruleset (the bots pick from it).

**Engine: none.** All three are hooks and pure queries the sim already had. Their look-only state
(when Ra's charge fizzled and how full it was, whom its flare struck, where Poseidon's crash
splashed, when the Hydra's newest head grew) never feeds back into a fight. The prototypes' extra
`BumpTarget.wallGap` (for the pinning trident) is not added: the same 630 whole fights (each new
ball against every ball, six seeds) replay identically with and without it.

### 2. Counters, measured (500 seeds, the full `pnpm balance`, every ball)

| Ball     | Overall | Strong wins                                                                | Strong losses                                         | Worst side | Sensitivity |
| -------- | ------: | -------------------------------------------------------------------------- | ----------------------------------------------------- | ---------: | ----------: |
| Ra       |   52.2% | Bloom 71.4, Vampire 70.8, **Frost 66.7**, Tortoise 65.9, Mirage 65.1       | Archer 72.2, Boomerang 71.3, Inferno 67.2             |       27.4 |         5.9 |
| Poseidon |   51.2% | Spider 69.4, Thorns 66.3                                                   | Jouster 72.0, Titan 71.4                              |       28.0 |         8.3 |
| Hydra    |   51.5% | Tortoise 72.2, Necromancer 70.6, Battery 68.8, Mirage 67.8, Berserker 66.6 | Venom 75.9, Inferno 71.2, Boomerang 68.8, Hunter 66.1 |       23.8 |        14.5 |

Between them: Poseidon over Ra 63.1 (edge), Ra over the Hydra 60.0 (edge), Poseidon and the Hydra
even (52.3). Every pair has an entry with its level and a reason in `counter-map-ra.ts`,
`counter-map-poseidon.ts` or `counter-map-hydra.ts`, labelled by the one rule.

Why, from the mechanics:

- **Ra:** balls that hit it often, even lightly, never let it charge (the Archer's and Boomerang's
  shots, the Inferno's burns; the Spider's webs, the Kraken's grip and the Quake's shockwaves for
  edges). Slow, sturdy or healing balls that bump it seldom let it charge and eat the flare: the
  Frost's long, slow fights are exactly the quiet Ra needs, so **Ra is the Frost's new predator**.
- **Poseidon:** balls that need their place on the court (the Spider's webs, the Hunter's snares)
  or answer only bumps (Thorns; nearly all of Poseidon's damage is the wall) lose to it; the grown
  Titan barely moves in the wave, and the Jouster's lance meets it head-on before the waves add up.
- **Hydra:** hard hitters feed it heads (the Tortoise's, Battery's and Berserker's big bumps, the
  Necromancer's skulls, the Mirage's plain bumps); small hits grow nothing (the Venom's poison, the
  Inferno's burns, the Boomerang's shots), and every head slows it for the Hunter.

### 3. The rules, and what is close

Every hard rule passes with the three in (the full run's targets): every ball 45-55%, the worst
pair 22.5/77.5 (the Speedster over the Hunter, unchanged by this batch), draws 0.5%, median match
15.8 s, comebacks 18.8%, every pair inside its band, no ball over six strong wins or losses and each
new ball two or more each way. The worst sensitivity is the Venom against the Jouster, 17.7 points
(a warning, as since ruleset 24).

Close to a limit, and to watch:

- **The Tortoise (4/6) and the Bloom (5/6) reach six strong losses**, the most allowed: Ra and the
  Hydra both beat the Tortoise, Ra beats the Bloom. Any later ball that beats either breaks a hard
  rule. Poseidon's Bloom pair is held at 63.8% (an edge) on purpose: anything that hits often beats
  the Bloom, and Poseidon's waves every 3 s keep it just under strong.
- **Ra over the Frost, 66.7%:** strong, under its 68% aim. CI's fixed seeds, below.
- **The Hydra's Venom pair, 75.9% against it,** two points from 78; its sensitivity, 14.5, is just
  under the 15 warning.
- **Poseidon's own comebacks are 21.9%** in its own row (the roster's, which the target counts, are
  18.8%): its crashes land on whoever is ahead.
- **Shape (a warning, ADR 0076): 19 balls are off it, from 10.** Ra (5/3) and the Hydra (5/4)
  have a strong win over the 2-4 aim; Poseidon is on it (2/2). Their counters gain wins (the
  Inferno and the Hunter 4/2, the Archer 5/4, the Boomerang 4/6) and their prey losses (the
  Vampire 2/5, the Spider 1/4, the Mirage 2/4, the Tortoise 4/6, the Bloom 5/6, Thorns 5/4). The
  Frost goes to 4/4, on the shape (its fourth predator).

**The Speedster** (ADR 0091 addendum): 0.13 speed per stack takes it to 4/5, one loss under the
limit; none of the three beats it (Ra 53.0 even, Poseidon 52.6 for it, the Hydra 59.6 an edge).

**CI's fixed seeds 0-149** (`pnpm balance:ci`, every rule passes): Ra over the Frost **69.3%**
(over its 68% aim there); the Speedster over the Hunter **78.0%**, exactly on the 22/78 line as in
#270 (it passes; this batch doesn't move it); the Venom over the Hydra 73.3%; worst side 22.0%;
comebacks 19.1%. Every NEAR is inside CI's allowance (the full run allows none and has none).

### 4. Looks, tips and sounds

Each look shows its ability and where it is up to (ADR 0071, 0072), with a reduced-motion version;
the style guide shows each in its states (`sections-batch-10.ts`).

- **Ra** (`ball-designs/ra.ts`, `ra-effects.ts`): a gold sun disc with twelve rays and a kohl-lined
  eye. Its rays are its charge meter: dim bronze, they light white-hot one by one clockwise from the
  top, the halo pulsing faster (at most three a second); sparks draw in over the last second and the
  rays shiver. A hit that cuts a charge of a sixth or more snuffs the lit rays out with a puff. The
  flare: the arena's own hit-pause (38 is past full impact), Ra white-hot, an additive ring of light
  with ray spikes, heat shimmer and sparks, and every ball it hit scorched and smoking as it is
  thrown back. No screen shake: the arena shakes only on knockouts.
- **Poseidon** (`ball-designs/poseidon.ts`, `sea-effects.ts`): a deep-blue ball, a slim gold
  trident leaning through it (barbed prongs, a collar with a gem, a bronze outline and a highlight),
  the sea in its lower half swirling round the shaft. The sea is its tide, rising to the brim as the
  next wave nears while a swell forms at the wall it will come from; the wave is water (a curling
  foam-capped crest over a translucent moving body, spray ahead), the carried ball rides in foam,
  and a splash bursts off the wall where it crashes.
- **Hydra** (`ball-designs/hydra.ts`, `hydra-necks.ts`, `hydra-effects.ts`): a portrait, like the
  Kraken and the Hunter: a field of scales and only necks and heads, rising from below the edge. Each
  neck is a tapering S widening into a horned dragon head side-on (open jaws, fangs, a slit gold
  eye), a frill over the join; one big head at first, each new head fanning in as the others spread
  and shrink, to a crown of five. A new head bursts out with a slash and flying scales; the heads
  sway.
- **Sounds** (`voices/sun-sea-heads.ts`, read from state changes in `state-cues.ts`): Ra's flare (a
  rising bright chord) and fizzle (a falling sizzle), Poseidon's wave (a low rushing swell) and
  splash (a wet slap and droplets), the Hydra's hiss as a head bursts out.

## Consequences

- Thirty-five balls. Ruleset 24's series show the older-link notice; `SAME_FIGHTS_AS` stays empty
  and the bots, which read the levels, change their picks.
- The Tortoise and the Bloom have no room for another strong loss, the Boomerang still none (it
  beats Ra and the Hydra, so it gains two wins), and the Speedster one.
- The Inferno's identity rule ("its own hits are the second lightest") lists Poseidon beside the
  Banshee as a ball whose real hit is elsewhere (the wall); Storm's strike stays the biggest single
  ability hit (Ra's flare is 38).
- Fixtures moved: the Best of 5 bot-pick test now plays seed 1 (seed 4 no longer goes five rounds);
  the saved sudden-death series (#270's seed 41538) still draws round 1 three times.
