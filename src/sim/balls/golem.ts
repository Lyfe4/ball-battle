import { STANDARD_BALL_RADIUS } from '../constants.ts';
import { defineBall } from '../define-ball.ts';
import { percentOf } from './how-it-works.ts';

export type GolemState = Readonly<Record<string, never>>;

/** A single hit up to this lands whole on its stone. */
export const STONE_CAP = 18;
/** The share of a hit's part past STONE_CAP that still lands. */
export const PAST_CAP_SHARE = 0.4;

/** What a hit of `amount` lands on the Golem: whole up to STONE_CAP, PAST_CAP_SHARE of the rest. */
export function stoneOf(amount: number): number {
  return amount <= STONE_CAP ? amount : STONE_CAP + (amount - STONE_CAP) * PAST_CAP_SHARE;
}

/**
 * The Golem (ADR 0105): stone. The part of any single hit past STONE_CAP, whatever dealt it (a
 * lance, a bump, a flare, a curse's burst, a spear), lands only at PAST_CAP_SHARE; every hit up to
 * the cap lands whole. Big hitters chip it; small, steady hitters wear it down.
 */
export const golem = defineBall<GolemState>({
  id: 'golem',
  name: 'Golem',
  description: 'Stone: big hits mostly break on it.',
  color: '#8e9aa8',
  ability: { name: 'Stone', shownBy: { kind: 'hitReduced' }, tipOn: 'self' },
  howItWorks: [
    `Any single hit past ${String(STONE_CAP)}, bump or not, lands only ${percentOf(PAST_CAP_SHARE)} of the part past ${String(STONE_CAP)}.`,
    `Hits of ${String(STONE_CAP)} or less land whole, so many of them wear it down.`,
  ],
  radius: STANDARD_BALL_RADIUS,
  speed: 730,
  maxHealth: 69,
  contactDamage: 25,
  initialAbilityState: {},
  incomingDamageOf: (_self, amount) => stoneOf(amount),
  hooks: {},
});
