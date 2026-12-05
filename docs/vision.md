# Vision

Where BallBattle is heading. It guides design and balance decisions so today's work doesn't paint
the future into a corner. Built so far: series against a bot (Best of 3 and 5, ADR 0017, 0048), a
backend that issues secret seeds and verifies every series with its ruleset's frozen bundle
(ADR 0051, 0052), and live friend matches in Reveal and Showdown (ADR 0053). Accounts, ranked
play, an open queue, progression and an app-store release are not.

## Long-term goal

BallBattle is heading towards a real downloadable game: accounts, a backend, live PvP with friends
and then ranked, leaderboards, a game currency, random unlocks and in-app purchases. Everything
below the draft (the deterministic sim, `verifySeries`, ruleset versions) is built so that this
can sit on top of it. Rules that hold however it is built:

- **Progression: start with about 5 balls, unlock the rest with an in-game currency** (owner's
  decision, 2026-11-18). The currency is earned by playing; it may also be sold to skip the grind,
  but everything stays unlockable by playing.
- **A ball is never a stronger version of another ball**, and every ball stays inside the balance
  targets. Owning more balls is allowed to be an advantage: more options in the guessing game.
  Fairness comes from three things instead: **rating-based matchmaking** (a new player meets other
  new players), **never selling a ball directly for real money**, and **a starter set that can win
  on its own**.
- **The server issues seeds and verifies every result with `verifySeries`.** A client never picks
  a seed and its reported result is never trusted (built for friend matches, ADR 0052).
- **Currency and unlocks are stored on the server, never trusted from the client.** A client shows
  what the server says it owns; it never grants itself anything.
- **Paid random rewards need a legal check before shipping.** In Australia, in-game purchases with
  random rewards force at least an M rating, and simulated gambling (such as a roulette wheel)
  forces R18+. Prefer a pack or chest reveal over a roulette wheel, and check every market the game
  ships in. **If the currency can be bought, chests opened with it count as paid loot boxes**:
  Australia rates the game M at minimum, the app stores require the odds of every item to be shown
  before purchase, and Belgium bans them. **Buying a chosen ball directly with the currency, with no
  chests, avoids all three.**

Rough order:

1. **Built:** a backend and live friend matches: a friend challenge played live in Reveal or
   Showdown, guests welcome, unrated, on staging and deploy previews (ADR 0052, 0053, 0055). Live
   play with a friend came before any open queue; play by turns is built and hidden.
2. **Next:** a public beta of friend matches, online play in the published game.
3. Accounts, ranked play with seasons, and leaderboards: an open queue with rating-based
   matchmaking (then a weekly ladder against the bot).
4. Progression and unlocks: a free currency earned by playing.
5. An app-store release (likely Capacitor around the web build).
6. Paid cosmetics; paid random unlocks only after the legal check.

## Player vs player

- **Live friend matches are Reveal and Showdown only** (ADR 0053): each takes turns, so both
  players watch and answer each other's picks. **Blind is played against the bot only.**
- Each player builds a lineup of **3 balls** (5 in a Best of 5) without seeing the other's; the
  format decides how they meet: Reveal takes turns showing first and answering, Showdown opens
  round 1 together and then the round's winner shows first (ADR 0021, 0035).
- **Best of 3** decides the match. It stops as soon as one player has two round wins (2-0 ends
  it; round 3 is only played at 1-1).
- **Best of 5 is the planned default for ranked play against real players** (2026-11-14): five
  balls, first to three (ADR 0048), so one lucky round decides less when a rating is at stake.
  Best of 3 Reveal stays the main mode against the bot (ADR 0046), where a quick series suits.

Every round is still an ordinary deterministic match (ADR 0001): two balls and a seed.

## The core fun: building a lineup

You build a lineup of three balls, set its order and watch the plan fight it out. Your choices set
the odds; each fight still plays out its own way. The interesting decision is a read of the
opponent: "they opened with a Speedster last time, so I'll lead with the Vampire." That only works
if matchups lean:

- Balls have **soft counters**: a counter is _favoured_, not guaranteed. Picks matter, but no
  pick is hopeless, and the fight still has to play out.
- Hard counters (a matchup that is decided before it starts) remove the reason to watch; a flat
  field (every matchup 50/50) removes the reason to pick.

## Future balance targets for this mode

These are the targets `pnpm balance` checks since the roster redesign (ADR 0045, group 4), with
three honest levels since ruleset 20 (ADR 0073), sharper counters since ruleset 21 (ADR 0074),
28 balls since ruleset 22 (ADR 0075), the shape as a warning since 2026-11-21 (ADR 0076) and 30
balls since ruleset 23 (ADR 0077).

- **Three levels, one rule.** From the full run, a pair whose better side wins 65% or more is a
  **strong counter** (▲▲, about 7 in 10), 58% up to 65% an **edge** (▲, about 6 in 10), anything
  closer **even** (=). Players see all three; the bots read them (Normal ranks by level, Hard plays
  70 / 60 / 50 / 40 / 30%).
- **No ball has more than six strong wins or six strong losses**, and every ball added after
  ruleset 22 has **at least two of each**, so it has something to fear and something to hunt.
  (The Vampire's seven losses were allowed by name until its Thirst brought it to four in ruleset
  23, ADR 0077; no ball is allowed over since.)
- The **shape** is a warning, not a gate (ADR 0076): ideally two to four strong counters each way,
  the two counts within one (a fifth where one visible mechanic gives it). Players don't feel a
  fifth counter; "no room" in the shape was blocking good new balls. Edges aren't counted: a small
  lean a player can't plan around. **The even pick has its own shape:** the Brawler (beats nobody, loses only to Thorns and, since ruleset 27, the Golem: the plain default, ADR 0049, 0105) never loses the guess badly and never wins it big. (The Magnet was the other until ruleset
  18, ADR 0058.)
- **No matchup worse than 22/78.**
- **Every ball wins 45-55% overall.**

### Gaps for future balls

The roster has known gaps in that shape, warned about by `pnpm balance` and listed under "The
shape" in `docs/balance-summary.md`. Numbers can't close them (ADR 0045, group 4): each needs a
ball whose kind of hit is new. When balls are next added, these are the kinds to look for:

Since ruleset 20 the shape counts strong counters only (ADR 0073). Ruleset 21's number changes
(ADR 0074) brought the Archer, Thorns, Magnet, Necromancer, Bomber, Bloom, Battery and Frost to
it, and ruleset 22's three new balls (ADR 0075) the Sniper, Ghost, Inferno, Boomerang and
Spartan. Ruleset 23 (ADR 0077) fixed the Vampire (2/7 to 3/4, its Thirst) and the Archer (5/3 to
4/4), and its two new balls are on it, but their counters took others off: eleven balls were off
it. Ruleset 24's Hunter and Tortoise (ADR 0091) are on it themselves, fixed the Necromancer (2/2)
and the Banshee (2/3) and gave the Frost its predator, but took the Bloom off (5/5): ten balls
were off it. Ruleset 25's Ra, Poseidon and Hydra (ADR 0096) gave the Frost a fourth predator (Ra;
4/4, on the shape) and the Speedster its boost, but their rows took nineteen balls off it: their
counters gain wins (the Inferno and Hunter 4/2, the Archer 5/4, the Boomerang 4/6) and their prey
losses (the Vampire 2/5, the Spider 1/4, the Mirage 2/4, the Tortoise and Bloom at six). A warning
rather than a failure (ADR 0076). Ruleset 27's Scorpion, Golem, Mole, Pirate and Trickster (ADR 0105)
put the Golem (3/3) and Pirate (2/2) on it and leave the Scorpion (5/4), Mole (4/5) and Trickster
(5/2) off it; their rows take the Vampire (2/6) and the Kraken (3/6) to six strong losses, and 24
balls are off it. Each waits on an ability tweak or a new ball, since one-number changes move a
ball's whole row:

- **Vampire (2/6) and Kraken (3/6): at the hard limit since ruleset 27.** The Pirate's broadside is
  most of the Vampire's health; the Mole tunnels under the Kraken's tentacles.

- **Tortoise (4/6) and Bloom (5/6): at the hard limit since ruleset 25.** Ra's flare and the
  Hydra's heads both beat the slow, sturdy Tortoise; Ra's flare is most of the Bloom's health. The
  next ball that beats either breaks a hard rule.
- **Speedster (4/5, ruleset 25) and Boomerang (4/6): the Boomerang at the hard limit.** The Hunter gave the Speedster the
  win it needed, but the Tortoise's shell halves the small hits both live on, a sixth loss each.
  The next ball that beats either breaks a hard rule, so before it ships the Speedster needs a
  small boost (or an ability tweak that takes a loss away), and the Boomerang likewise: no new
  ball can take a loss away. Ruleset 25 gave the Speedster 0.13 speed per stack (ADR 0091
  addendum, ADR 0096): 4/5, one loss under the limit.
- **Bloom (5/6):** its regrowth outlasts the slow Tortoise, a fifth win, and Ra's flare is its sixth
  loss. One fewer slow plain bumper would close its wins.

- **Titan (1/1):** growing evens its fights out. One more ball it beats by mass would close it
  (round 8's Cowboy throws by lightness, 82-87%, but its other prey had no room).
- **Quake (3/1):** small, wide shockwaves chip every ball alike; only the floating Balloon shrugs
  them off. Its third win is the Jouster, whose charges glance off a wall-bouncer. A second ball
  that shrugs off small hits, or keeps it off the walls, would close it.
- **Spider (1/3):** its webs slow every wall-bouncer a little; only the Speedster loses. Prey whose
  power runs on its own speed would close it; the Frost now has its predator (the Hunter), so the
  slow it shares with the Frost is no longer the blocker.
- **Slime (2/0):** nothing beats it. To beat a split you must hit both halves at once and survive
  their double bumps: a sturdy area hitter. Its second win is the Jouster (small halves make a
  lance glance).
- **Thorns (5/3) and Hex (5/3):** the Mirage and the Jouster bump hard, which spikes throw back,
  and the Mirage's big health feeds the curse. A fifth win from one mechanic each, not yet named.
- **Kraken (2/5):** a fifth loss from the Jouster (dead on into the anchored Kraken).
- **Necromancer and Banshee: closed in ruleset 24 (ADR 0091).** The Tortoise's shell halves the
  skulls' bites (the Necromancer's second loss, 65.1%, its thinnest pair) and the wail is the one
  hit it can't touch (the Banshee's second win).

The history below counts counters at 62%, as the map did then.

Known gaps at ruleset 19 (ADR 0049, 0050, 0056, 0057, 0058, 0060):

- **Something that beats the Titan.** Only Thorns holds the grown Titan, which beats one ball and
  loses to one. **Closed in ruleset 16 (ADR 0056):** the Storm's and Bomber's second loss, the
  Battery, which stores part of every big strike or blast and throws it back on its next bump. The
  Battery and the Chrono now share the "blunts one big hit" niche, so the next ball for a gap
  should find a different kind of hit.
- **A second win for the Sniper and the Quake, and fewer losses for the Vampire.** The Sniper
  beats only Thorns. The Spider gave the Quake its second loss (ADR 0049), but the Quake's win over
  the Chrono dropped to the grey zone in the same retune. The Vampire beats the Berserker and the
  Hex and loses to four. A ball that loses to one heavy shot, or that hits hard and rarely enough
  to lose to small shockwaves, would close these. **Closed in ruleset 13:** the Spartan's second
  win (the Hex: a small burst, halved again by its shield). **Closed in ruleset 17 (ADR 0057):** the
  Sniper's second win, the Spartan: a 0.2 s lock is too quick for a planted shield to step off, so
  the Sniper beats the Spartan and Thorns. **Closed in ruleset 19 (ADR 0060):** the Vampire's third
  win, the Slime, whose two halves feed its lifesteal twice; its allowance is gone. The Quake is
  still open.
- **Fewer wins for the Berserker.** It beats five balls that hit rarely. The Hex (one burst, one
  rage) and the Frost now beat it, so it loses to four (ADR 0049), but it still needs its "up to
  five wins" allowance.
- **Five losses for the Bloom (ruleset 14, ADR 0050).** It regrows only after 2 s untouched, so
  every ball that hits it often wins: the Archer, Boomerang, Inferno, Venom and the grown Titan.
  It needs an "up to 5 losses" allowance; a ball that hits rarely but hard enough to beat it would
  take one of those places.
- **A second loss for the Ghost.** While phased nothing touches it, so a quarter of every kind of
  hit misses alike and only the Bloom beats it (ADR 0049, 0050). A ball whose hit can't be phased through
  in time (a lasting area it can't leave, say) would give it a second weakness.
- **The Brawler beats nobody (accepted).** It is the plain default, the ball to pick knowing
  nothing (ADR 0049).
- **A second loss for the Magnet: a ball that beats it in a brawl (ruleset 18, ADR 0058).** A hit
  from range (a projectile or minion) starts its pull at once, so it beats the Archer, Boomerang and
  Necromancer and is no longer an even pick; only Thorns beats it. A ball that never hits from range
  meets only its timed pull, so one that wins the brawl the pull forces would be its second loss.
  (Every weaker Magnet lifts the Frost first, and the Frost has no room.)
- **Five losses for the Archer (ruleset 19, ADR 0060, owner's decision).** The Slime's split
  outlasts one arrow at a time, a fifth loss beside the Magnet, Necromancer, Speedster and
  Berserker; its four wins keep it within 1. It has an "up to 5 losses" allowance, like the
  Bloom's. A change that takes one of the Archer's losses (the Magnet's is the newest, the
  Necromancer's 73% the largest) closes it. Every Slime that beats the Sniper beats the Archer by
  as much or more, so the Slime itself can't be tuned off it.
- **The Slime didn't fill the Magnet's gap (ADR 0060).** It brawls up close, so it meets only the
  timed pull, as planned, but the brawl is dead even (51%); a Slime strong enough to beat the
  Magnet beats the Speedster, Archer and Sniper far too hard first.
- **A ball that stuns or silences, built on the ability clock.** The Glitch (its bump switched the
  other ball's ability off) was parked in ADR 0050: on its own it turns each fight into a plain
  stat check. Its engine work is kept on `proto/bloom-glitch`: each ball keeps an ability clock
  (the match tick less the ticks its ability was off), so every cooldown, rhythm and countdown
  pauses in one place and the renderer draws paused timers paused. A future stun or silence
  should start from there, with a counter that comes from its own mechanic rather than from
  removing the other ball's.

Draws matter more in a best-of-3: a round needs a winner, and mirror matches will be common with
blind picks. See Decisions below.

## Planned order

1. **Round structure against a bot lineup, locally.** Pick 3 in order, the bot picks 3, play the
   best of 3. No network. **Done (2026-11-05, ADR 0017):** pure series logic in
   `src/sim/series.ts` that a server can re-run, a replaceable random bot, the lineup builder and
   scoreboard, and links that replay a whole series.
   - **Draft formats (2026-11-05, ADR 0019), to put the skill in picking:** _reveal, then order_
     (both lineups revealed, then each side orders its own in secret) and _loser picks next_ (the
     loser of a round picks its next ball after seeing the winner's next one; the winner keeps its
     order; replaced by Showdown, ADR 0035), next to today's blind order. Both are playable against the bot so the better one can
     be chosen by playing; which becomes the PvP default is open.
   - **Reveal takes turns (2026-11-05, ADR 0021).** Reveal-then-order turned out to give the
     player's order no value against the bot (`docs/reveal-measurements.md`). Reveal now takes turns
     showing first: round 1 the bot shows and the player answers, round 2 the player shows and the
     bot answers with its best counter, round 3 is what is left. Good play is worth about 13 points
     of series chance over bad play, and each side shows first once, so it suits PvP as it stands.
   - **A coin toss decides who shows first (2026-11-06, ADR 0029).** The bot no longer always
     leads: a seeded toss, replayed from the series seed and checked by `verifySeries`, picks who
     shows first in round 1. Good play stays worth about 12 points whoever wins it.
   - **Bot levels and Showdown (2026-11-07, ADR 0035).** The bot plays at Easy, Normal or Hard, so
     it is an opponent to read rather than a rule to learn; every choice is still seeded, in the
     link and verified. Showdown replaces Loser picks next: both open round 1 at once, then the
     winner shows first and the loser answers. Measured (`docs/series-measurements.md`): the
     levels move the series chance by 3-5 points (soft counters cap it), choices are worth 5-11
     points at every level, and Reveal keeps more skill than Showdown, so Reveal stays the main
     mode for now. Pick screens show each ball's odds against every opponent ball, never the
     bot's move.
2. **PvP: live friend matches came first (ADR 0052, 0053).** Planned as asynchronous play against
   saved lineups; built as friend challenges played live, with play by turns kept and hidden. The
   server issues the seeds and re-simulates every series with its ruleset's frozen bundle. The two
   rules set for it (2026-11-05) hold:
   - **The server issues the seed, after both players have locked in their lineups.** A client
     never picks it (today's `generateSeed` is for local play only): a seed known before lock-in
     lets a player choose a lineup for that seed, and a client-chosen seed can be rerolled until
     it gives a win.
   - **A result counts only once the server has re-simulated it** with `verifySeries`
     (ADR 0022) under the same `RULESET_VERSION` the series was played with. A result from
     another ruleset is replayed under the server's or rejected, never accepted as reported. The
     known match results checked in Chromium, Firefox and WebKit (ADR 0023) are what let a
     browser's fight and the server's re-simulation be the same fight.
3. **Progression and unlocks** (see Long-term goal). About 5 starter balls, the rest bought with a
   currency earned by playing. A new ball is a new option in the guessing game, never a stronger
   version of an old one; owning more is an advantage that rating-based matchmaking keeps fair.

## Decisions

### Aiming is dropped (2026-11-07)

- **A launch choice was tested three times, and dropped.** Aiming v1, a free launch angle
  (`docs/experiments/aiming-measurements.md`); bigger balls, to see if they rescued it
  (`docs/experiments/bigger-balls-experiment.md`); and aiming v2, a few clear launch choices, an opening strike
  and launches inside Reveal's turns (`docs/experiments/aiming-v2-experiment.md`). Every version either barely
  mattered (about 2 points, since an 18-second fight washes out the launch) or broke the counter
  map. So skill stays in the draft. Skill beyond the draft would need an input during the fight,
  which is a separate idea.

### Where the skill is (2026-11-05)

- **In picking, not in aiming.** A chosen launch direction was measured and turned out to be a
  second blind guess rather than a skill (`docs/experiments/aiming-measurements.md`, ADR 0018); bigger balls
  did not change that and broke the counter map (`docs/experiments/bigger-balls-experiment.md`). The draft
  formats of ADR 0019 move the skill into picks made with information: the opponent's lineup, or
  the winner's next ball. Reveal's first version still left no decision against the bot; it now
  takes turns showing first (ADR 0021), measured in `docs/reveal-measurements.md`.

### Counter map (2026-11-04)

- One soft triangle, which comes from the balls' mechanics: **Speedster > Archer > Vampire >
  Speedster**. Plus **Storm > Vampire** (ranged damage denies lifesteal, as the Archer's does)
  and **Speedster > Storm** (it outruns the warnings). Archer vs Storm is even.
- **The Brawler is the safe pick: even (45-55%) against every ball except Thorns** (from ADR 0045
  group 4 to ruleset 12 it also beat the fading Ghost; the phasing Ghost of ADR 0049 is even with
  it, so it beats nobody). It is an
  even pick: a blind pick that never loses the guess badly and never wins it big. The counter-map
  test lists its counters exactly.
- **Thorns is the Brawler's one designed counter** (2026-11-04, ADR 0013). Reflection scales with
  the attacker's hit, so the hardest hitter hurts itself the most on the spikes. A safe pick also
  needs one known counter, so that it isn't a dominant blind pick. The counter-map test names
  Thorns explicitly as the Brawler's only non-even matchup.
- The map is data in `src/sim/counter-map-*.ts` (a bot reads it, ADR 0019); the reasoning and results are in ADR 0010.
- **Later balls** (ADR 0012-0015) each bring one favoured and one unfavoured matchup from their
  mechanics: Frost > Speedster, Storm > Frost; Venom > Thorns, Vampire > Venom; Berserker >
  Speedster, Vampire > Berserker; Speedster > Sniper, Sniper > Thorns; Quake > Speedster,
  Frost > Quake. Ranged and ability damage beating Thorns is one theme (Archer, Storm, Venom,
  Sniper); telegraphed attacks losing to the Speedster and instant ones beating it is another.
- **Counter density** (2026-11-05, ADR 0016): pair-specific interactions add Venom > Berserker
  (poison numbs rage), Berserker > Frost (it can't be slowed), Frost > Venom (the cold shortens
  poison), Archer > Frost (arrows land on the slowest ball) and Quake > Archer, Storm and Sniper
  (shockwaves stagger, and a staggered ball can't aim). Every ball but the Brawler, Thorns, the
  Sniper and the Quake now has at least two favoured and two unfavoured matchups.
- **Counter pass** (2026-11-06, ADR 0028): favoured now means 62-72%. The two invisible rules
  (rage can't be slowed, the cold shortens poison) are gone; every rule left shows a cue the moment
  it acts, and phasing is one general rule. Abilities were strengthened to sharpen counters, and
  pairs that sat between even and favoured were mapped by what they measure.
- **Rules versus new balls** (2026-11-05): counter-creating interaction rules are capped at about
  one per ball and must show on screen; the remaining gaps (a second prey for the Sniper, a second
  predator for the Quake, Thorns' 1 / 4) are for new balls to fill (ADR 0016 addendum).
- **Batch 3** (2026-11-05, ADR 0026) fills them with new balls, not rules. The **Magnet**'s pull
  forces a brawl: it beats the balls weak up close (Speedster, Archer, Storm, Venom, Sniper, Quake,
  Necromancer) and Thorns beats it. The **Ghost** phases through contact hits: it beats the
  Speedster and loses to every ball whose attack never needed contact (Archer, Storm, Sniper,
  Quake, Necromancer). The **Necromancer**'s minions draw aimed attacks: it beats the Archer and
  Sniper and loses to the Quake (a shockwave clears its minion) and the Berserker (every pop feeds
  its rage). The Sniper and Thorns gain a second prey and the Quake a second predator.
- **Batch 4** (2026-11-06, ADR 0034) adds three mechanics: the **Chrono** rewinds half a second
  once a match when knocked out, which undoes one big hit (favoured vs Speedster, Storm, Sniper;
  the Vampire and Venom are favoured over it); the **Titan** grows and gets heavier, so light
  hitters lose the trade (vs Speedster, Archer, Venom, Necromancer; Thorns and Inferno over it);
  the **Inferno** leaves burning patches (vs Ghost, Necromancer, Titan, Thorns; the Speedster and
  Archer over it). Planned counters the data didn't support (Archer and Sniper over the Titan,
  Inferno over the Frost) were replaced.
- **Batch 5** (2026-11-07, ADR 0043) adds three reusable mechanics and four balls. The
  **Boomerang**'s boomerang hits going out and coming back (vs Vampire, Ghost, Inferno; the
  Speedster, Quake, Titan, Necromancer and Bloom over it). The **Bomber**'s bombs blow when an
  enemy ball runs into one, so the fastest ball runs into most (vs Speedster; the Archer over it).
  The **Guardian**'s shield soaks part of the next hit and regrows (vs Vampire; Venom, Inferno and
  Thorns over it). The **Bloom** regrows a little after each hit if left alone (vs Boomerang,
  Necromancer, Bomber; Venom and Thorns over it). A full-block shield and uncapped regrowth were
  measured first and capped, because contact hits are rare and heavy here: a full block
  hard-countered every heavy hitter, the Brawler most of all. The Brawler stays even with all four.
- **Roster redesign** (2026-11-08, ADR 0045, `docs/roster-redesign.md`): every ball does one
  clear thing that works the same on any ball, and the three interaction rules (shock, stagger,
  numbed rage) are gone with their spark. Favoured pairs come in two bands: a kind of hit decides
  the sharp ones (72-78%), movement the softer ones (62-72%). It ships in four groups; group 1
  brings the Storm, Quake, Berserker, Vampire, Archer, Sniper and Boomerang to their new abilities.
- **The Hex, the Spider and the phasing Ghost** (2026-11-14, ADR 0049): the **Hex**'s bump curses,
  and 3 s later the mark bursts for a quarter of the cursed ball's full health (vs Speedster,
  Frost, Berserker, Inferno; the Vampire, Ghost, Spartan and Bloom over it). The **Spider** webs
  the walls it bounces off; a ball that bounces off a web is slowed and nipped (vs Speedster,
  Quake, Chrono; the Archer, Bomber and Bloom over it). The **Ghost** phases one second in four:
  nothing touches it then, and passing through a ball hits it (vs Venom and the Hex; the Bloom
  over it). The rules that a phased ball can't be aimed at or pulled are gone, so phasing is one
  rule. The lane fix stays parked (below).
- **The Spartan and the Bloom's pause** (2026-11-12, ADR 0047): the **Spartan** replaces the
  Guardian. It plants its shield (every hit does half, and it slows) for about 2 s, then throws its
  spear (vs Vampire; the Storm and Chrono over it). The **Bloom**'s regrowth pauses for a second
  after every hit, so it beats balls that hit rarely and loses to streams of small hits (Venom
  over it now, Venom's second win).
- **The Bloom's patient regrowth** (2026-11-14, ADR 0050): the **Bloom** regrows only after 2 s
  untouched, then 1 health every 12 ticks, and stays a closed bud while it waits (vs Frost,
  Berserker, Ghost, Chrono; the Archer, Boomerang, Inferno, Venom and Titan over it). The Titan
  goes from speed 740 to 750 to keep its one win. The Glitch, measured alongside, is parked.
- **The Slime and the Spider's used-up webs** (2026-11-17, ADR 0059, 0060): the **Slime** splits
  in two at half health and the enemy must finish both halves (vs Archer, Sniper: one aimed hit
  finishes one half; the Spider and Vampire over it: webs catch both halves, lifesteal feeds on
  two). A **Spider**'s web that catches a ball is used up, so a ball that keeps bouncing back to
  one wall (the Chrono) is even with it; the Spartan now beats it.
- **The Balloon, the Banshee and the Kraken** (2026-11-20, ADR 0075): the **Balloon** floats, so
  area hits land at half and shots hit it harder (vs Inferno, Bomber, Storm, Quake; the Boomerang,
  Archer and Sniper over it). The **Banshee** wails every few seconds and nothing blocks it (vs
  Ghost, Vampire; the Chrono, Archer and Titan over it). The **Kraken**'s tentacles rise where its
  enemy is heading, hold it and crush it, more for a bigger ball, while it anchors (vs Titan,
  Spider, Vampire; the Storm, Sniper, Ghost and Spartan over it). The Archer goes to 47 health.
  Ten balls off the shape become six.
- Replaces the first version of this decision (a second triangle, Brawler > Speedster > Storm >
  Brawler), which stat tuning could not reach: the Brawler has no ability, so nothing in its
  mechanics favours it against one ball more than another.
- Bands, checked by `pnpm balance` (`LEVEL_BANDS` in `scripts/counter-map.ts`; ADR 0073, replacing
  ADR 0028's addendum and ADR 0045 group 4's): a **strong counter** passes at 68-75%, warns at 65-68%
  or 75-78% and fails outside 65-78%; an **edge** passes at 59-64%, warns within a point of 58% or
  65% and fails outside 58-65%; an **even** pair passes with no side over 55%, warns at 55-58% and
  fails at 58%; **no matchup is worse than 22/78**. The bands meet, so there is no grey zone, and a
  full run has no NEAR: a pair outside its band is mislabelled. CI's 150-seed run keeps a NEAR
  allowance of three standard errors.

### Mirror draws (2026-11-04)

Mirrors draw far more than other pairs (500 seeds: Speedster 17%, Archer 5%, Brawler 4.6%,
Storm 3.4%, Vampire 2.4%; non-mirrors 0-0.6%). Causes: two Speedster stack bonuses (ability
damage, outside the lethal tiebreak) finishing both balls in one tick, mirrored cooldowns firing
on the same tick, and equal raw contact damage.

- **Decision: replay a drawn round with a new seed** (option B), derived from the round seed and
  the attempt number so a server can regenerate and verify it. **Cap: 3 plays; if all three draw,
  a coin flip seeded from the round seed decides the round, shown as sudden death** (ADR 0017).
- **Implemented with the best-of-3 round structure** (ADR 0017). **No sim change** for draws:
  the lethal tiebreak and cooldown timing stay as they are.
- Rejected for now: a wider sim tiebreak for every same-tick mutual knockout (would resolve
  80-95% of mirror draws but changes the sim), and seeded cooldown offsets (only fixes the Archer
  and Storm pattern).

### Quiet stretches: the shrinking arena and Ghost phasing are dropped (2026-11-12)

- **Measured in prototypes, recorded in `docs/experiments/quiet-stretches-experiment.md`.** A shrinking
  arena cuts late quiet stretches but not the largest source (the first seconds of a fight), and
  moves 23 pairs by 8+ points (the Bloom 49.8% to 40.2%). Ghost phasing drops the Ghost from 45.4%
  to 35.1%, and the health that restores it breaks the Brawler's pinned edge over the Ghost. Both
  dropped, as are the face-off charge and a wider wall turn.
- **Kept: the lane fix** (`proto/contact-A`: no bounce leaves within 10° of the wall's
  perpendicular). It drops the Storm from 51.5% to 47.3% and puts Storm vs Chrono at 21.6/78.4.
  Measured with the Hex, Spider and Ghost (`docs/experiments/new-balls-proposal-3.md`), it knocked eight balls
  off their shape on its own, so ruleset 13 shipped without it (ADR 0049). It stays parked on
  `proto/contact-A` for a retune of its own. The Spider does more for quiet stretches: fights with
  a 10 s+ stretch with no damage fall from 32% to 4% against it.
- **Timed Ghost phasing came back in a new form** (ADR 0049): with a spectral hit as it passes
  through, the phasing Ghost is fair (50.3%) where the old phasing measured 35.1%.
