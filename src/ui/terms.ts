// The game's words for hits, one place (ADR 0101). A ball's manual page folds the terms its own
// text uses under "Words"; the numbers are read from the sim's constants, as How it works is
// (ADR 0049), so a definition never goes stale. Two things players must never read: "from afar"
// and "small hit" (each meant several rules), so each ball says its own rule instead.
import { necromancer, MINION_DAMAGE } from '../sim/balls/necromancer.ts';
import { ghost, PHASE_CYCLE_TICKS, PHASE_TICKS } from '../sim/balls/ghost.ts';
import { percentOf, secondsOf } from '../sim/balls/how-it-works.ts';
import { REFLECT_SHARE } from '../sim/balls/thorns.ts';
import { POISON_TICKS } from '../sim/balls/venom.ts';
import { HELD_SHARE, POISON_DAMAGE, POISON_INTERVAL_TICKS, SLOW_FACTOR } from '../sim/status.ts';
import type { BallDefinition } from '../sim/types.ts';

export interface Term {
  /** The word or words as a heading. */
  readonly name: string;
  /** What it means, one or two short sentences. */
  readonly meaning: string;
  /** Whether a ball's own text uses this term. */
  readonly usedIn: RegExp;
}

/**
 * The head-on rule in one sentence. The arena's one-time head-on tip says the same words, so the
 * tip and the manual teach one rule (`MIN_IMPACT_MULTIPLIER` is a quarter: `terms.test.ts`).
 */
export const HEAD_ON_SENTENCE = 'A bump does full damage dead on, down to a quarter at a glance.';

/** Every term, in the order a manual page lists them. */
export const TERMS: readonly Term[] = [
  {
    name: 'Bump',
    meaning: 'Two balls touching. Both hit each other at once, each with its own bump.',
    usedIn: /\bbump/i,
  },
  {
    name: 'Head-on / glancing',
    meaning: `${HEAD_ON_SENTENCE} Half at 60° off; speed doesn’t matter.`,
    usedIn: /head-on|glanc|dead on/i,
  },
  {
    name: 'Any other hit',
    meaning:
      'Every hit that isn’t a bump: shots, area hits, skulls, poison, and the hits some balls add as they touch.',
    usedIn: /\bany other hit|\bany hit (of \d+ or more )?but a bump/i,
  },
  {
    name: 'Shot',
    meaning:
      'Anything fired or thrown across the court: arrows, Sniper shots, boomerangs, spears. Aimed at the nearest enemy, a nearer skull or the Mirage’s copy.',
    usedIn: /\bshots?\b|\barrows?\b|\bspears?\b|\bboomerangs?\b/i,
  },
  {
    name: 'Area hit',
    meaning:
      'A hit on a marked patch of court: lightning, shockwaves, bombs, fire, snares. Get out in time and it misses.',
    usedIn: /\barea hits?\b|\blightning\b|\bshockwaves?\b|\bbombs?\b|\bfire\b|\bsnares?\b/i,
  },
  {
    name: 'Skull',
    meaning: `The ${necromancer.name}’s minion: it bites the first enemy it reaches for ${String(MINION_DAMAGE)}. A shot or an area hit destroys it.`,
    usedIn: /\bskulls?\b/i,
  },
  {
    name: 'Slowed, poisoned, held',
    meaning: `Slowed: ${percentOf(SLOW_FACTOR)} slower. Poisoned: ${String(POISON_DAMAGE)} damage every ${secondsOf(POISON_INTERVAL_TICKS)} s, ${String(Math.floor(POISON_TICKS / POISON_INTERVAL_TICKS))} times. Held: moves at ${percentOf(HELD_SHARE)}. A new one restarts the clock, never stacks.`,
    usedIn: /\bslow(s|ed)?\b|\bpoison|\bheld\b|\bholds?\b/i,
  },
  {
    name: 'Spikes',
    meaning: `The Thorns sends back ${percentOf(REFLECT_SHARE)} of every bump it takes. That hit sets off nothing: no rage, thirst or rewind.`,
    usedIn: /\bspike/i,
  },
  {
    name: 'Phased',
    meaning: `For ${secondsOf(PHASE_TICKS)} s of every ${secondsOf(PHASE_CYCLE_TICKS)} s the ${ghost.name} passes through everything; no hit lands but the Banshee’s wail.`,
    usedIn: /\bphas/i,
  },
  {
    name: 'Nothing blocks it',
    meaning: 'The Banshee’s wail lands whole through shields, shells, phasing and floating.',
    usedIn: /nothing blocks|\bthe wail\b/i,
  },
];

/** A ball's own words: its one line and How it works. */
export function textOf(ball: BallDefinition): string {
  return [ball.description, ...(ball.howItWorks ?? [])].join(' ');
}

/** The terms a ball's own text uses, in the table's order. */
export function termsOf(ball: BallDefinition): readonly Term[] {
  const text = textOf(ball);
  return TERMS.filter((term) => term.usedIn.test(text));
}
