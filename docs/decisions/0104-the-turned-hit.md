# 0104: The turned hit, and a look under ground

- Status: Accepted
- Date: 2026-12-05
- Amends: ADR 0045 (no interaction rules: one rule that sorts hits by kind, and its two guards)
- Builds on: ADR 0003 (abilities are hooks and pure queries), ADR 0045 and 0075 (a defence on both
  damage paths; an unblockable hit), ADR 0049 (phasing), ADR 0056 (a defence is told what dealt a
  hit)
- Proposal: `proposals-balls4/PROPOSAL.md`, round 3 (never merged), the Trickster's version (b),
  accepted by the owner after playing it

## Context

The Trickster (ruleset 27, ADR 0105) turns attacks back: while its ring is full, the next enemy
ability hit about to land on it makes the two balls swap places, and the hit lands on the attacker
instead. Nothing in the sim could do that. A defence (`incomingDamageOf`) can take a share of a hit,
or add to it, but it cannot move balls or send the hit somewhere else. The Mole (also ruleset 27)
tunnels under the court: it is phased, as the Ghost is (ADR 0049), but phased balls are drawn
see-through, and a see-through Mole reads as a second Ghost.

## Decision

### 1. `turnHitOf`: one query, asked on the ability-damage path

A ball's definition may declare `turnHitOf(self, hit)` (`src/sim/types.ts`, `src/sim/trick.ts`): a
pure query of its own state that returns its new ability state when it turns the hit, or undefined.

- **Where it is asked.** Every ability hit takes one path, the `damage` action in
  `apply-actions.ts`: hooks' damage and `dealAbilityDamage` (shots, returning shots, zones' strikes
  and pulses, minions' bites, poison). The query is asked there, before the target's defence. The
  other damage path, contact (`combat.ts`), never asks: **a bump is never turned**. That is the
  line the Battery and the Mole already draw between a bump and an ability hit.
- **What a turn does.** The two balls change places, each keeping its own heading and kept inside
  the court by its own radius (`swapPlaces`). The hit then lands on the attacker, whole, through the
  attacker's own defence, named as dealt by the ball that turned it. A `hitTurned` event says who
  turned what, from where to where: the look, the tip and the sound read it, and nothing in the sim
  remembers it.
- **Who is asked.** Only a living ball, about a living enemy's hit (`sideOf`, so a Slime half is
  never turned on its twin), and only for a hit of more than 0.

### 2. Its two guards

- **An unblockable hit is never turned** (the Banshee's wail, ADR 0075). This is the rule that
  already exists, "nothing blocks it", not a new one: the wail is unblockable to every defence, and
  a turn is a defence.
- **A turned hit is never turned again.** The landed hit goes straight to the attacker's defence;
  the attacker is not asked. This only matters when two Tricksters meet: without it one hit would
  bounce between them within a tick. It is a loop guard, not a counter.

### 3. ADR 0045, said plainly

ADR 0045 says every ability does one clear thing on any ball, and no rule exists only where two
abilities meet. The turned hit keeps the first part: it is one rule for every enemy ability hit,
whoever sent it, and no pair has a rule of its own. The Thorns' spikes, the Hex's curse burst and
the Venom's poison are turned because they are ability hits, not by name.

**It bends in two places, and this record accepts both:**

1. **It sorts hits by kind.** Bumps are left out, and every ability hit is in. That is a rule
   about kinds of hit, which ADR 0045 allows (it is how the Battery and the Mole already work), but
   it means a ball's counters to the Trickster depend on how it deals damage, so the Hydra and the
   Golem, which only bump, are its strong counters.
2. **The loop guard is a rule only the mirror ever shows.** It is the one place a second ability
   changes what the first does, and it exists so a hit cannot bounce forever. Mirror draws are
   4.6% at 500 seeds.

A turned poison tick also swaps the two balls. It follows the rule, but it is the least readable
case; the Venom pair is even (55.8 / 43.5), so no counter rests on it.

### 4. A look under ground

A ball design may set `underground` (`src/render/ball-designs/types.ts`). A phased ball whose design
sets it is drawn solid, as earth, never with the Ghost's faded body and broken outline, nor its
faded trail (`drawnSeeThrough`, `src/render/phased-look.ts`). The sim does not change: the Mole is
phased exactly as the Ghost is (nothing touches it, it is still aimed at and pulled, ADR 0049).

### 5. No fight changes

Nothing in today's roster declares `turnHitOf` or `underground`, so no fight changes: ruleset 26's
fingerprint (`ruleset.test.ts`) and the 552 known results (`src/golden`, run in the unit suite) are
unchanged, with no `RULESET_VERSION` bump.

The prototype also passed each hit's origin (`from`) to `incomingDamageOf`, for a shield that faced
one way (the Athena, not chosen). None of the five chosen balls reads it, so it is not added.

## Consequences

- `trick.test.ts` pins the rule with test-only balls: the swap and the whole hit on the attacker
  (through its own defence), no turn before the charge, the charge spent, never the wail, never a
  turned hit again, never a bump, and a real shot in flight turned back on its shooter. Six of its
  ten tests fail with the query switched off, and the wail's with its guard off.
  `phased-look.test.ts` pins the look under ground.
- A future ball that reacts to hits by moving balls uses `turnHitOf`; a defence that only takes or
  adds a share stays `incomingDamageOf`.
