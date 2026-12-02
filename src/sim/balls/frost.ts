import { STANDARD_BALL_RADIUS } from '../constants.ts';
import { defineBall } from '../define-ball.ts';
import { SLOW_FACTOR } from '../status.ts';
import { percentOf, secondsOf } from './how-it-works.ts';

/**
 * Every ball Frost touches is slowed for this long: its cruise speed drops by SLOW_FACTOR
 * (ADR 0012). Refreshed, never stacked, by every new contact.
 */
export const SLOW_TICKS = 270;

/**
 * Slow and sturdy; every hit chills the target. Slowed balls cruise much slower, which cuts what
 * speed feeds: the Speedster's speed and the wall bounces that build its stacks, and the Quake's
 * wall hits that send out its shockwaves (ADR 0045).
 */
export const frost = defineBall({
  id: 'frost',
  name: 'Frost',
  description: 'Every bump slows its enemy right down; it is slow itself.',
  color: '#bae6fd',
  ability: { name: 'Slow', shownBy: { kind: 'status', status: 'slowed' }, tipOn: 'struck' },
  howItWorks: [
    `Its bump slows the other ball by ${percentOf(SLOW_FACTOR)} for ${secondsOf(SLOW_TICKS)} s.`,
    'Each new bump starts the slow again; it never stacks.',
  ],
  radius: STANDARD_BALL_RADIUS,
  speed: 720,
  maxHealth: 83,
  contactDamage: 22,
  initialAbilityState: {},
  hooks: {
    onHitBall: ({ other }) => [
      { kind: 'applyStatus', targetId: other.id, status: 'slowed', durationTicks: SLOW_TICKS },
    ],
  },
});
