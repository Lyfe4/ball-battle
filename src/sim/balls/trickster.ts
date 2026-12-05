import { STANDARD_BALL_RADIUS } from '../constants.ts';
import { defineBall } from '../define-ball.ts';
import { secondsOf } from './how-it-works.ts';

export type TricksterState = Readonly<{
  /** The tick its ring is full again. */
  readyAt: number;
  /** The tick it last turned a hit (-1 before any). Read by its look only. */
  swappedAt: number;
}>;

/** Ticks its ring takes to fill, from the start and again after each trick. */
export const TRICK_CHARGE_TICKS = 750;

/**
 * The Trickster (ADR 0105): its ring fills where you can see it, starting empty. While it is full,
 * the next enemy ability hit about to land on it (a shot, a strike, a bomb, a skull, a wave,
 * spikes) is turned (`turnHitOf`, ADR 0104): it changes places with the attacker, and the hit lands
 * on the attacker instead, whole. That empties the ring. A bump has nothing to turn, and the
 * Banshee's wail is never turned.
 */
export const trickster = defineBall<TricksterState>({
  id: 'trickster',
  name: 'Trickster',
  description: 'Turns a hit back on whoever sent it, swapping places.',
  color: '#b8407f',
  ability: { name: 'Trick', shownBy: { kind: 'hitTurned' }, tipOn: 'self' },
  howItWorks: [
    'While its ring is full, the next shot, area hit, skull or spike about to hit it lands on whoever sent it: they swap places, and it hits them whole.',
    'A bump has nothing to turn: it takes it and keeps its charge. Nothing blocks the wail, so the wail is never turned.',
    `The ring starts empty and fills in ${secondsOf(TRICK_CHARGE_TICKS)} s; each trick empties it.`,
  ],
  radius: STANDARD_BALL_RADIUS,
  speed: 770,
  maxHealth: 67,
  contactDamage: 25,
  initialAbilityState: { readyAt: TRICK_CHARGE_TICKS, swappedAt: -1 },
  hooks: {},
  turnHitOf: (self, hit) =>
    hit.tick < self.abilityState.readyAt
      ? undefined
      : { readyAt: hit.tick + TRICK_CHARGE_TICKS, swappedAt: hit.tick },
});
