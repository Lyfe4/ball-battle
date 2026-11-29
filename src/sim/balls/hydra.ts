import { STANDARD_BALL_RADIUS } from '../constants.ts';
import { defineBall } from '../define-ball.ts';
import { percentOf } from './how-it-works.ts';

export type HydraState = Readonly<{
  /** Heads grown so far (it starts with one, which isn't counted). */
  grown: number;
  /** The tick its newest head grew (-1 before any). Read by its look only. */
  grewAt: number;
}>;

/** A hit that lands this much or more at once grows a head. */
export const BIG_HIT = 10;
/** Heads it can grow, on top of the one it starts with (five in all). */
export const MOST_HEADS = 4;
/** What each grown head adds to its bump. */
export const BITE = 5;
/** The share of its speed each grown head takes. */
export const SLOW_PER_HEAD = 0.03;

/**
 * The Hydra (ADR 0096): every hit it takes that lands BIG_HIT or more at once grows a head, up to
 * MOST_HEADS: each adds BITE to its bump and takes SLOW_PER_HEAD of its speed (`cruiseSpeed`).
 * Small hits (poison, burns, chip shots) grow nothing.
 */
export const hydra = defineBall<HydraState>({
  id: 'hydra',
  name: 'Hydra',
  description: 'Every big hit it takes grows a head: a harder bite, a little slower.',
  color: '#147a62',
  ability: { name: 'Heads', shownBy: { kind: 'hook', hook: 'onDamageTaken' }, tipOn: 'self' },
  howItWorks: [
    `Every hit of ${String(BIG_HIT)} or more it takes grows a head, up to ${String(MOST_HEADS + 1)} in all.`,
    `Each new head adds ${String(BITE)} to its bump and takes ${percentOf(SLOW_PER_HEAD)} of its speed.`,
  ],
  radius: STANDARD_BALL_RADIUS,
  speed: 760,
  maxHealth: 71,
  contactDamage: 20,
  initialAbilityState: { grown: 0, grewAt: -1 },
  cruiseSpeed: (state, stats) => stats.speed * (1 - SLOW_PER_HEAD * state.grown),
  contactDamageOf: (self, stats) => stats.contactDamage + BITE * self.abilityState.grown,
  hooks: {
    onDamageTaken: ({ world, self, amount }) =>
      amount >= BIG_HIT && self.abilityState.grown < MOST_HEADS
        ? [
            {
              kind: 'setAbilityState',
              state: { grown: self.abilityState.grown + 1, grewAt: world.tick },
            },
          ]
        : [],
  },
});
