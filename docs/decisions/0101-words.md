# 0101: Words, and saying what a ball does

- Status: Accepted (2026-12-03)
- Date: 2026-12-03
- Builds on: ADR 0024 (ball text is read from the definitions), ADR 0036 (the arena tip is the
  one-liner), ADR 0049 (How it works, written from the constants)

## Context

A playtester on ruleset 24 (feedback 1) was confused by the game's hit words: bump, shot, area
hit, "small hit", "from afar", head-on and glancing. Two of his examples were wrong in the text
itself, not just vague:

- The Vampire's "a hit from afar speeds it up": the code starts its thirst on any hit that isn't a
  bump (`vampire.ts`), touching ones too (poison set off 173 of 176 thirst starts against the
  Venom), and never on the Thorns' spikes (0 of 78), because damage sent back fires no hooks.
- The Tortoise's "small hits land half": "small" meant 6 or less here, but 10, 15 or 20 on the
  Hydra, Battery and Chrono.

The manual's stat row said "Contact hit", the one place that word appeared; everywhere else it is a
"bump". No glossary existed.

## Decision

1. **Every ball says its own rule.** "From afar", "from range", "small hit" and "contact hit" are
   banned from every ball's one-liner, ability name and How it works (`terms.test.ts`): each ball
   gives its number or its kind of hit instead. Eighteen lines changed (the report's sixteen, plus
   the Archer's "wins from afar" and the Venom's "a few small hits" the ban found), and the Kraken's
   "wrapped" ball is "held", the status's own word. The counter reasons keep "from afar" as plain
   English: they describe a matchup, not a rule.
2. **One table of terms, `TERMS` (`src/ui/terms.ts`).** Ten terms: Bump, Head-on / glancing, Any
   other hit, Shot, Area hit, Skull, Slowed, poisoned, held, Spikes, Phased, Nothing blocks it.
   Every number is read from the sim's constants, as How it works is (ADR 0049); a fraction written
   in words (the head-on floor, "a quarter") is pinned to its constant by a test.
3. **A folded "Words" under How it works on every ball page**, in the same look, listing only the
   terms that ball's own text uses (each term carries the words that mark its use: "lightning" is
   an area hit, "arrows" are shots). A ball whose text uses none (the Bloom, Poseidon) shows no
   fold.
4. **The head-on rule has one sentence**, `HEAD_ON_SENTENCE`: "A bump does full damage dead on,
   down to a quarter at a glance." The glossary entry starts with it and the arena's one-time
   head-on tip says the same words.
5. **The manual's stat label is "Bump"**.

The text stays in the definitions (`description`, `howItWorks`): the ruleset fingerprint reads
fights, bot choices and series only, never text (`ruleset.test.ts`), so no ruleset bump (ADR 0022).
Frozen bundles keep their old text; they are never shown.

One counter reason was untrue: Ra vs the Necromancer said the flare clears skulls. The flare hits
balls only; a skull dies to a shot, an area hit or time. `ra-skulls.test.ts` pins that, and the
reason now says the flare passes them by.

## Not chosen

- **Tap a term** (option 2B): every term word in ball text tappable, with a delegated tooltip.
  Matching words in plain strings and a 44 px target per word on a phone cost more than a fold
  that a curious player already opens.
- **A glossary page or a third Balls tab**: a route and a screen key for a page few would open; the
  `?` legend stays for symbols (ADR 0025).

## Consequences

- A new ball's text must pass the ban; its fold appears by itself if its text uses a term.
- A new term goes in `TERMS` with the words that mark it, and a test that some ball uses it.

## Addendum (2026-12-03): finding a ball

Feedback 1 also said what a ball does was only in the Balls tab, and the manual's previous and next
were hard to find on a phone (at the foot of every page, 2 to 4.8 screens down).

1. **A phone's step bar.** On a phone held upright the manual's steps are a bar that stays just
   above the tab bar: "‹ Archer · 5 of 35 · Frost ›". It is the page's last part, sticky, so at the
   end of a page it rests in its own place and hides nothing; the page's colour covers what scrolls
   under it, as the screen footer's does. Its buttons keep the standard 48 px (a compact button's
   look would need a class a desktop doesn't want). At 200% text its names wrap rather than widen
   the page. Beside and on a desktop nothing changes: the steps sit under Try it, with no count.
2. **The chosen ball's line** (`ball-line.ts`). Under the lineup's tray and the draft's trays, the
   ball just chosen: its name, its one-liner (the arena tip's sentence, ADR 0036) and "About the
   Storm ›", a link to its page. Back returns to the lineup or the draft, kept as they were (the
   setup's tray and the draft session are already saved, ADR 0042, 0095). Before a choice it says
   "Tap a ball to see what it does."; its room (three lines: the name and one-liner take two at
   most, the link has its own) is kept from the first frame, so a tap changes words, never the
   layout. After a reload it tells the tray's last ball. In a device's first draft it waits behind
   the coach until the first pick, which already moves the screen (at 390 x 664 the coach and the
   line together pushed the pool under the main action); on a desktop it never waits (2026-12-04:
   it was missing beside the first draft's coach, though the room was there; `data-waits`, hidden
   only below the desktop query). Beside and on a desktop it ends the left column. Against the
   bot only: a live lineup or draft runs on a clock, and leaving it for a page there would cost a
   pick, so those screens are unchanged.
