# 0105: Scorpion, Golem, Mole, Pirate and Trickster (ruleset 27)

- Status: Accepted
- Date: 2026-12-05
- Builds on: ADR 0003 (abilities are hooks; seeded randomness), ADR 0010 and 0015 (counters from
  mechanics), ADR 0036 (teaching in the arena), ADR 0045 (no interaction rules), ADR 0049 (phased),
  ADR 0064 (each ball's own sounds), ADR 0071 and 0072 (a look shows its ability and where it is up
  to), ADR 0073 (three levels, one rule), ADR 0076 (the shape as a warning), ADR 0096 (the last
  batch), ADR 0100 (hit effects v3), ADR 0104 (the turned hit and a look under ground)
- Proposal: `proposals-balls4/PROPOSAL.md` and its review page (never merged: kept out of the
  repository with its clips); accepted by the owner with the round 3 tunes, the Pirate in its round 3
  form and the Trickster's version b

## Context

The fourth round of new balls screened eight ideas. Three were recommended (Scorpion, Golem, Mole);
the owner also took the Pirate, reworked into a tough, slow ship that fires only at what comes
alongside, and the Trickster (round 3, version b), which needed ADR 0104's engine hook. The
prototypes (`proto/balls4-play`, `proto/balls4-trick`) were reference only: each ball is rebuilt
here from `origin/main`, and the five replay the prototypes' fights exactly (30 seeds, every pair,
both orders: no difference).

## Decision

### 1. The balls

| Ball      | Colour             | Health | Bump | Speed | Ability                                                                                                                                                                                                                                                                                                                                  |
| --------- | ------------------ | -----: | ---: | ----: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scorpion  | amber `#c2610c`    |     64 |   14 |   760 | **Sting.** When an enemy closing on it comes within 95, its cocked tail strikes a random moment later (a 30% chance each tick, from the seeded PRNG): 8 damage, and the enemy is flung back (a `steer` of 0.7) before its bump lands. Then 2 s (120 ticks, up to 20 more) to cock again.                                                 |
| Golem     | slate `#8e9aa8`    |     69 |   25 |   730 | **Stone.** Any single hit past 18, bump or not, lands only 40% of the part past 18 (`incomingDamageOf`, shown by `hitReduced`). Hits of 18 or less land whole.                                                                                                                                                                           |
| Mole      | earth `#9b7360`    |     59 |   16 |   760 | **Burrow.** Every 5 s, if its enemy is 450 or more away, it tunnels at it for up to 1 s, a fifth faster: phased (bumps and shots pass over it), area hits land at 35%. It comes up beside its enemy and bursts for 12 on every enemy within 45. A design flag (`underground`, ADR 0104) draws it as a solid mound, never see-through.    |
| Pirate    | sea teal `#2a8a9a` |     68 |   14 |   750 | **Broadside.** When an enemy is within 220 and abeam (at most 0.42 of its heading), it fires a slow cannonball (480 a second, range 360, 30 damage) straight out of each side at once; never ahead, behind or far. 7 s to reload.                                                                                                        |
| Trickster | magenta `#b8407f`  |     67 |   25 |   770 | **Trick.** Its ring starts empty and fills in 12.5 s. Full, the next enemy ability hit about to land on it (a shot, area hit, skull, spike or poison tick) is turned (`turnHitOf`, ADR 0104): the two swap places and the hit lands whole on its sender. Never a bump, never the Banshee's wail (unblockable), never a turned hit again. |

One-liners (each fits two lines on a phone): "Its tail stings what comes close and flings it
back.", "Stone: big hits mostly break on it.", "Tunnels at a far enemy and bursts up beside it.",
"A tough ship: broadsides at whatever comes alongside." and "Turns a hit back on whoever sent it,
swapping places." Each has a "How it works" from its constants and an arena tip (the Sting on the
ball struck; Stone, Burrow, Broadside and Trick on itself). The Mole's words never say "phased":
that word is the Ghost's (ADR 0101), and the Mole is seen as a mound, not a ghost.

**Roster order.** Each joins the balls it fights like, never the end: the Scorpion after Thorns
(punishes coming close), the Mole after the Ghost (passes under things), the Golem after the
Tortoise (takes less of a hit), the Pirate after the Spartan (a tough ball with a heavy shot), the
Trickster after the Mirage (tricks where a hit meets it). The order is part of the ruleset.

**Engine:** ADR 0104 (the turned hit, the `underground` look), merged first with no fight changed.
Everything else is hooks and actions the sim already had.

### 2. Counters, measured (500 seeds, the full `pnpm balance`, every ball, exit 0)

| Ball      | Overall | Strong wins                                                      | Strong losses                                                      |
| --------- | ------: | ---------------------------------------------------------------- | ------------------------------------------------------------------ |
| Scorpion  |   50.1% | Hydra 68.2, Battery 67.3, Golem 66.8, Chrono 66.7, Hunter 66.3   | Quake 69.8, Archer 67.7, Poseidon 66.4, Inferno 65.2               |
| Golem     |   48.1% | Trickster 69.7, Brawler 67.2, Magnet 67.2                        | Thorns 73.4, Scorpion 66.8, Kraken 65.9                            |
| Mole      |   50.9% | Poseidon 72.6, Ra 71.7, Spider 71.0, Kraken 67.9                 | Banshee 76.3, Quake 74.6, Ghost 70.9, Jouster 68.3, Trickster 65.9 |
| Pirate    |   53.7% | Vampire 73.6, Balloon 67.0                                       | Mirage 76.8, Chrono 71.7                                           |
| Trickster |   50.9% | Hex 72.7, Sniper 72.5, Spartan 69.9, Necromancer 67.1, Mole 65.9 | Hydra 70.6, Golem 69.7                                             |

Between them: the Scorpion over the Golem 66.8 (strong), the Golem over the Trickster 69.7
(strong), the Trickster over the Mole 65.9 (strong), the Pirate over the Scorpion 63.9 and the
Trickster over the Pirate 62.2 (edges), the Mole over the Scorpion 60.0 and the Golem 61.8 (edges);
the Mole and Pirate, the Golem and Pirate, the Scorpion and Trickster even. Every pair (185) has an
entry at its measured level in `counter-map-scorpion.ts`, `-golem.ts`, `-mole.ts`, `-pirate.ts` or
`-trickster.ts`, and a reason checked against fights in `src/ui/balls/reasons/reasons-<ball>.ts`.
The run matches the proposal's round 3 measurement on all 820 rows.

Why, from the mechanics:

- **Scorpion:** a ball that must come close is stung and thrown out before its bump lands (the
  Battery's stored bump, the Chrono's, the Hunter's); stings of 8 grow no Hydra head and land whole
  on the Golem. Anything that hurts it from outside 95 never meets the tail (the Archer, Quake,
  Poseidon, the Inferno's fire).
- **Golem:** single big bumps break on the stone (the Brawler, the Magnet) and so does the
  Trickster's: it only bumps, so its ring has nothing to turn. Small, many hits get through whole
  (Thorns' spikes on its own big bumps, the Scorpion's stings, the Kraken's squeeze).
- **Mole:** balls that sit back behind zones, webs or tentacles are dug under and burst beside
  (Poseidon, Ra, the Spider, the Kraken). Hits that reach under ground (the wail, shockwaves), a
  ball already phased (the Ghost), a head-on lance as it surfaces, and the Trickster turning its
  burst beat it.
- **Pirate:** a broadside of 30 is most of a light ball (the Vampire) and a shot the Balloon takes
  harder. The Mirage's copy draws its shots wide, and the Chrono rewinds a cannonball.
- **Trickster:** a ball whose damage is one big ability hit loses it on itself (the Hex's burst,
  the Sniper's shot, the Spartan's spear, the Necromancer's skull, the Mole's burst). Balls that
  only bump give it nothing to turn, and it is then a plain bumper (the Hydra, the Golem).

### 3. The rules, and what is close

Every hard rule passes (the full run's targets): every ball 45-55%, the worst pair 22.5/77.5 (the
Speedster over the Hunter, unchanged), draws 0.6%, median match 15.9 s, comebacks 18.4%, every
pair inside its band, no ball over six strong wins or losses and each new ball two or more each
way. The worst sensitivity is still the Venom against the Jouster, 17.7 points (a warning).

Close to a limit, and to watch:

- **Six strong losses: the Vampire (2/6, the Pirate's broadside) and the Kraken (3/6, the Mole),
  beside the Tortoise, the Boomerang (4/6) and the Bloom (5/6).** None has room for another.
- **Six strong wins: the Archer and Thorns (each gains a new ball), the Hydra and the Jouster.**
- **Two steep new pairs:** the Mirage over the Pirate 76.8 and the Banshee over the Mole 76.3, a
  point or so from 78. CI's fixed seeds, below.
- **The Brawler's even pick** (ADR 0013, 0049) now loses strongly to Thorns and the Golem: the
  Golem's stone is exactly what a plain bump meets. `EVEN_PICKS` and the docs say so (the
  proposal's decision 3a).
- **Shape (a warning, ADR 0076):** the Golem (3/3) and Pirate (2/2) are on it; the Scorpion (5/4),
  the Mole (4/5) and the Trickster (5/2) are off it, listed by the run. 24 balls are off it.

**CI's fixed seeds 0-149** (`pnpm balance:ci`): see the pull request; every rule passes there.

### 4. Identity rules

- The Magnet's "biggest bump" rule now names the Golem and Trickster, which tie it at 25.
- The Pirate's cannonball, made heavier for the Balloon by its own rule (×1.4), lands 42 on it,
  exactly the Storm's strike: `identity.test.ts` checks it never passes the Storm.
- `biggestHit` and `topCruiseSpeed` list the five (the Mole's top speed is its tunnel's).

### 5. Looks, tips and sounds

Each look shows its ability and where it is up to (ADR 0071, 0072), with a reduced-motion still and
its phone size; each ball's icon is its default look. The style guide shows each state
(`sections-batch-11.ts`) and the court puffs (`court-puffs.ts`).

- **Scorpion** (`balls4/scorpion.ts`): a near-black scorpion seen from above on amber; its tail is
  its state: cocked high with a gold stinger when ready, whipped past the claws on the sting, lying
  back dull and rising as it recocks.
- **Golem** (`balls4/golem.ts`, `golem-face.ts`): a carved slate head with a mossy brow and a crack;
  a big hit breaking on it flares the eyes gold and lights the crack, inside the glance ring.
- **Mole** (`balls4/mole.ts`, `mole-earth.ts`): a velvet mole peeking from its hole, paws on the
  rim; clods kick up as its dive nears; under ground a solid mound of earth (`underground`); the
  burst throws earth and dust out of the hole (`puffs.ts`, read from consecutive worlds).
- **Pirate** (`balls4/pirate.ts`, `pirate-guns.ts`): a two-masted brig from above; its cannons run
  in after a broadside and out as it reloads; the broadside's flash and smoke leave from the exact
  points its `projectileFired` events give.
- **Trickster** (`balls4/trickster.ts`): a jester's split mask under a belled cap, a playing card in
  its band; the card is its ring, filling dark to gold and gleaming when full; a trick puffs smoke
  on it, a dashed gold arc runs from where it stood to where it went, and the hit's sparks land on
  the attacker (hits v3 follows `hitTurned`).
- **Sounds** (`voices/balls-27.ts`): the sting (a whip of air and a needle note), the stone (a
  gritty crunch and a gold bell), the dig and burst (scrabbles sinking; a rush of earth and clods),
  the broadside (a powder crack and two booms) and the cannonball's knock and rattle, the trick (a
  whoop and a sparkle) and the ring filling (a two-note chime). Each is heard in real fights and
  rendered unlike every other ball's (`voices-distinct.browser.test.ts`).

## Consequences

- Forty balls. Ruleset 26's series show the older-link notice; `SAME_FIGHTS_AS` is empty and the
  bots, which read the levels, change their picks.
- The Vampire and Kraken join the Tortoise, Boomerang and Bloom with no room for another strong
  loss.
- Fixtures moved: the saved sudden-death series plays seed 2243 (seed 41538's round 1 no longer
  draws).

## Addendum (2026-12-06): How it works leaves the definitions, and the bundle

The five balls took both builds past their budgets (`scripts/bundle-budget.ts`): the online build's
first script to about 128 kB (budget 120) and its scripts to 227.1 kB (budget 212). Saved first:
each ball's How it works (ADR 0049), about 4 kB of text gzipped, lived on the definitions, so it rode
in the first script though only the manual reads it. It moves to `src/ui/balls/how-it-works/`
(three roster-ordered parts and `howItWorksOf(id)`), still written from the abilities' constants,
which their ball files now export; the manual and the Words fold import it, so it is in the manual's
chunk. The first script lost 3.4 kB (online 124.6 kB, production 125.8 to 122.4 kB). The rest is
drawn in every fight, the home screen's included, and the reasons and sounds are already chunks,
so the budgets rise by the smallest steps past what was measured: the first script's to 125 kB, the
scripts' to 228 kB. `BallDefinition` has no `howItWorks` any more; nothing in a fight read it, and
the fingerprint hashes results only, so no ruleset changes.

## Addendum (2026-12-06): the Pirate's cannonballs are iron

- **Grey iron in flight.** The Pirate's cannonballs were the default shot: a dot and streak in the
  ship's sea-teal, which read as a magic bolt. They are grey iron now (`shot: 'cannonball'`,
  `projectiles.ts`): dark grey, lit from the upper left with a small glint, a lighter iron rim that
  keeps 3:1 on the floor (`arena-contrast.test.ts`), and a short grey smoke streak. Iron whoever
  fires it, a mirror match too; the hit's sparks keep the ship's colour (hit effects v3).
- **No reload state in the muzzles.** A loaded ball in each muzzle, an empty smoking bore after a
  broadside and the bore filling back were tried on paper against the style guide: a muzzle is
  0.05 of the radius, under a pixel on a 30 px phone ball and about 1.5 px on a desktop court, so
  it can't read where it matters and only adds four specks to the approved ship. The reload stays
  as it was: the barrels run in after a broadside and run out as it reloads, all the way out with
  the fuse lit when loaded, and the broadside's smoke is on the court (`puffs.ts`).
- **Style guide**: `?only=court-puffs` shows the broadside with both cannonballs in flight, moving
  and under reduced motion, large and at phone size.

## Addendum (2026-12-06): the Mole under ground is a mound of rubble

- **Rubble, not a sphere.** Under ground the Mole was a clean brown sphere with a few stones. Its
  body's edge is now its design's outline (`mole-mound.ts`): lumpy and broken, still roughly round
  (within 0.93 and 1.07 of r), so the fill, the flash and the edge follow it. Stones and clods stick
  out past it and crumbs lie round it (`over`, inside the 12% an outline may leave the circle), and
  the earth is darker in clumps where it is freshly turned along the crack (one dark oval read as a
  mouth). The clods inside still roll; the edge holds its shape. Solid, never see-through.
- **Nothing pokes out.** The claw tips that showed in the crack are gone in every underground state,
  at every size: the mound alone says the mole is under there.
- **Bytes.** Its edge and rubble are generated from a few numbers, not listed: the online build's
  first script had 361 bytes free under its 125 kB budget, and the listed version and the Pirate's
  cannonballs needed about 700. Together they now add about 300; no budget moved.
- **Draw cost** under ground, Chromium, the first version: +17% at full detail, +11% at phone size.
- **Style guide.** It drew a phased Mole see-through with the Ghost's dashed edge, which the game
  never does; it now asks the game's rule (`drawnSeeThrough`).
