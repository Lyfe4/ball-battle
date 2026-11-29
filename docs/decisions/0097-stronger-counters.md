# 0097: Ruleset 26 carries the draft into a frozen bundle; stronger counters measured, not adopted

- Status: Accepted (2026-11-30): ruleset 26 is ruleset 25's rules re-frozen with the draft in its
  bundle (`SAME_FIGHTS_AS` [25]). Stronger counters: not adopted; the approved targets can't be
  reached by tuning the balls' numbers. The options that could reach them are below, for the owner.
- Date: 2026-11-30
- Builds on: ADR 0004 (longer fights make matchups steeper), ADR 0010 and 0015 (counters from
  mechanics), ADR 0045 (no interaction rules; the 22/78 cap), ADR 0073 (three levels, one rule),
  ADR 0076 (the shape and the strong limits), ADR 0095 (the draft), ADR 0096 (ruleset 25)
- Measured in: the overnight run of 2026-11-29 (`.scratch/r26-log.md` in the `bb-r26` worktree,
  git-ignored), `proposals-skill/README.md` and `RANKED.md` (ruleset 24)

## Context

Two things met in ruleset 26. The online draft (ADR 0095 phase 2) needs a frozen ruleset whose
bundle (`rulesets/r<N>/sim.mjs`, ADR 0052) knows the draft: ruleset 25 was frozen before the draft
merged, so a server can't verify a drafted series under it. And stronger counters were planned for
the next ruleset.

A player who reads the marks should beat one who picks at random clearly more often than today.
The owner approved a ruleset 26 that steepens the counters: strong (▲▲) pairs about 76-80% for the
favoured side instead of about 70%, edges (▲) about 63-66% instead of about 61%, even pairs
unchanged, the pair cap moved from 78/22 to about 82/18, and every other balance rule kept. The
brief ruled out a global health multiplier (×1.5 was measured on ruleset 24: the Hex at 77.5%
overall, ten balls out of range) and asked for the mechanic behind each counter to be sharpened, then
each ball's health, bump or speed re-balanced.

## What was measured (ruleset 25, `pnpm balance`'s own fights)

**1. Every ball's levers, one at a time.** For each ball, the constant behind its counters (one
step, mostly ×1.5: the Archer's arrow damage, the Thorns' reflection, the Battery's store, ...), a
second constant of its rhythm or reach for nine balls (cooldowns, the Kraken's hold, the Bomber's
blast radius, ...) and its health (+25%), each played against every ball, 300 seeds in both slot
orders, on the same seeds as the base. Change in the ball's win rate (logit), by the map's standing:

| Lever                             | Its strong wins | Its even pairs | Its strong losses |
| --------------------------------- | --------------: | -------------: | ----------------: |
| Archer, arrow damage ×1.5         |           +1.22 |          +1.23 |             +1.34 |
| Venom, poison ×1.5                |           +1.70 |          +1.27 |             +1.69 |
| Boomerang, damage ×1.5            |           +0.78 |          +1.11 |             +1.31 |
| Thorns, reflection ×1.5           |           +1.29 |          +0.71 |             +0.47 |
| Battery, store ×1.5               |           +0.93 |          +0.02 |              0.00 |
| Magnet, pull after a hit ×1.5     |           +0.72 |           0.00 |              0.00 |
| Hunter, slow-prey multiplier ×1.5 |           +0.35 |          +0.05 |              0.00 |
| Thorns, health +25%               |           +2.33 |          +1.36 |             +1.06 |

Most mechanics move a ball's whole row alike: a stronger ability makes a stronger ball, not a
sharper counter. About 20 of the 113 strong pairs have a mechanic that moves them and little else
(the Battery's store, the Magnet's pull, the Hunter's prey, the Chrono's recharge, the Balloon's
weakness to shots, the Kraken's hold, the Jouster's lance on the Vampire).

**2. The best fit of those levers.** A least-squares fit of every lever (targets: strong 77.5%,
edge 64%, no even side over 55%, every ball 50%) predicts strong 72%, edge 61%. Applied and played
(150 seeds): strong 71.0% (70.0% before), edge 59.9% (60.4%), even pairs' better side 54.3% (53.6%).

**3. Sharpened mechanics with longer fights.** The pair-specific mechanics above, every ball's
health ×1.15, then three rounds of fitting each ball's health back to 46-54% overall (150 seeds):

|                        | Ruleset 25 |  Tuned |
| ---------------------- | ---------: | -----: |
| Strong pairs (mean)    |      70.0% |  72.1% |
| Edges (mean)           |      60.4% |  59.7% |
| Even pairs at 58%+     |         21 |     57 |
| Worst side of any pair |      22.0% |  12.3% |
| Median fight           |     15.9 s | 18.4 s |

**4. Longer fights alone** (every ball's health, diagnostic only):

| Health | Strong |  Edge | Even, better side | Median fight | Worst side |
| ------ | -----: | ----: | ----------------: | -----------: | ---------- |
| ×1.0   |  70.0% | 60.4% |             53.6% |       15.9 s | 22.0%      |
| ×1.3   |  72.5% | 62.9% |             56.3% |       20.6 s | 8.0% (Hex) |
| ×1.6   |  74.6% | 64.9% |             58.3% |       25.5 s | 1.0% (Hex) |

## Why it can't be done with numbers

- A longer fight steepens every pair by the same law (ADR 0004), and most even pairs lean 52-56%:
  they cross 58% as fast as the counters reach 76%. At ×1.6 the average even pair is past the cap.
- A fixed-size hit (the Banshee's unblockable wail, Ra's flare, the Chrono's rewind of a big hit, the
  Hex's share of full health) changes weight against every ball at once when health moves, so new
  steep pairs appear where the map says even (Chrono vs Hex 81%, Speedster vs Banshee 71%) and
  counters vanish (Jouster over Hunter 72% → 59%).
- Sharpening a mechanic that hits everyone the same way only moves the ball's overall, which its
  health then has to undo.

## What would reach the targets (for the owner)

1. **Mechanics that depend on the opponent**, ball by ball: the kind the Battery, Magnet and Hunter
   already have (an effect that is large against the balls it counters and nothing against the
   rest). That is ability design for about 25 balls, each with its look, sound, tip and how-it-works
   text, then a balance round: a ruleset's work per batch, not a night's.
2. **Longer fights plus a relabelled map**: health about ×1.6 with per-ball fits (the Hex's share,
   the Banshee's wail and Ra's flare scaled with it), fights about 25 s, and every even pair that
   crosses 58% relabelled as an edge with a mechanical reason (about 60 pairs). The map gets denser,
   which also helps skill, but fights get 60% longer and the shape and strong limits need a fresh
   look.
3. **Formats, no ruleset**: the draft already gives the reading player 70.5% (below); best of three
   fights a round or show two (RANKED.md) add more without touching a fight.

## Skill, measured (ruleset 25, 500 fights per ordered pair, 4,000 series a row)

Smart reads the marks; Casual plays an obvious favoured answer; Random picks at random.

| Format                                         | Smart vs Random | Casual vs Random | Smart vs Smart | Upsets (Smart vs Random) |
| ---------------------------------------------- | --------------: | ---------------: | -------------: | -----------------------: |
| Draft 6, Best of 5                             |           70.5% |            62.2% |          49.4% |                    33.4% |
| Reveal, Best of 5                              |           61.3% |            54.1% |          49.4% |                    34.1% |
| Draft 6, Best of 5, if strong 77.5% / edge 64% |           77.3% |            67.1% |          49.5% |                    26.6% |
| Reveal, Best of 5, same                        |           64.3% |            57.2% |          49.4% |                    29.3% |
| Draft 6, Best of 5, as tuned in 3. above       |           70.0% |            63.0% |          49.3% |                    32.7% |

With the game's own series rules: Smart vs Random in Best of 5 is 61.7% (Reveal), 57.8% (Showdown)
and 49.7% (Blind); Smart vs Smart 50.8%, 50.0% and 51.5%. Comebacks (a fight won by the ball once a
quarter of its health behind): 19.1% today, 17.7% as tuned.

The "if" rows steepen the measured table's strong and edge pairs (logit ×1.45 and ×1.30) and leave
the rest: they are what the approved targets would buy, about +7 points with the draft.

## Decision

- **Ruleset 26 is ruleset 25's rules, re-frozen.** `RULESET_VERSION` is 26 and `rulesets/r26/`
  holds a bundle with the draft (ADR 0095). Nothing a fight, a bot or a series reads changed: the
  fingerprint is ruleset 25's (`ruleset.test.ts` allows exactly this re-freeze to share it), the
  known results are the same, and `SAME_FIGHTS_AS` is [25] with today's bots, so every ruleset 25
  series and link still verifies and replays. The bots read the levels at 70% / 60% as before,
  which is what ruleset 25 measures (strong 70.1%, edge 60.9%, 500 seeds). A first, provisional
  version of this bump moved those odds to 78% / 64% ahead of fights that never came; that was
  undone before it merged.
- **Skill is unchanged by ruleset 26**: its fights are ruleset 25's, so the table above is both
  before and after.
- **Stronger counters are not adopted.** The rule changes prepared for them (strong from 70%, pass
  70-82, aim 75-80; edges 58-70, aim 61-67; the cap 18%) are not applied; they wait for whichever
  option above is chosen, in a ruleset of its own.
