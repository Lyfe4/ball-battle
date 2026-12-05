import { STANDARD_BALL_RADIUS } from '../constants.ts';
import { defineBall } from '../define-ball.ts';
import { sideOf } from '../side.ts';
import type { BallState } from '../types.ts';
import { percentOf, secondsOf } from './how-it-works.ts';

export type ScorpionState = Readonly<{
  /** The tick its tail is cocked again. */
  readyAt: number;
  /** The tick it last stung (-1 before any), and whom. Read by its look only. */
  stungAt: number;
  stungId: string;
}>;

/** How far past its edge its tail reaches, edge to edge: it stings before a bump lands. */
export const TAIL_REACH = 95;
/** What a sting deals: under the Hydra's big hit and the Golem's stone, so both take it whole. */
export const STING = 8;
/** Each tick something is in reach, the cocked tail strikes with this chance: a moment's wait. */
export const STRIKE_CHANCE = 0.3;
/** How far toward straight back a sting turns the ball it stings (a `steer` share, ADR 0026). */
export const FLING = 0.7;
/** Ticks for the tail to cock again after a sting. */
export const RECOCK_TICKS = 120;
/** Each recock comes up to this many ticks late, drawn from the match's seed. */
export const RECOCK_JITTER_TICKS = 20;
/** Its tail is cocked from this tick. */
export const FIRST_STING_TICK = 30;

/** The nearest enemy ball its tail can sting now: in reach and coming closer; undefined if none. */
export function stingTarget(
  self: BallState,
  balls: readonly BallState[],
  isPhased: (ball: BallState) => boolean,
): BallState | undefined {
  let best: BallState | undefined;
  let bestGap = Infinity;
  for (const ball of balls) {
    if (sideOf(ball) === sideOf(self) || ball.health <= 0 || isPhased(ball)) continue;
    const dx = ball.position.x - self.position.x;
    const dy = ball.position.y - self.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const gap = distance - ball.radius - self.radius;
    if (gap > TAIL_REACH || distance === 0) continue;
    const closing =
      -((ball.velocity.x - self.velocity.x) * dx + (ball.velocity.y - self.velocity.y) * dy) /
      distance;
    if (closing <= 0) continue;
    if (gap < bestGap) {
      best = ball;
      bestGap = gap;
    }
  }
  return best;
}

/**
 * The Scorpion (ADR 0105): once an enemy comes within its tail's reach while closing in, the
 * cocked tail strikes a moment later (STRIKE_CHANCE a tick, so two tails rarely strike together):
 * STING, and the ball is flung back before its bump lands. Then the tail takes RECOCK_TICKS to cock
 * again. Shots, area hits and grips never come within reach of the tail.
 */
export const scorpion = defineBall<ScorpionState>({
  id: 'scorpion',
  name: 'Scorpion',
  description: 'Its tail stings what comes close and flings it back.',
  color: '#c2610c',
  ability: { name: 'Sting', shownBy: { kind: 'hookDamage', hook: 'onTick' }, tipOn: 'struck' },
  howItWorks: [
    `A moment after an enemy comes within ${String(TAIL_REACH)} of it, its tail stings for ${String(STING)} and flings it back before it can bump.`,
    `Each tick, a cocked tail strikes with a ${percentOf(STRIKE_CHANCE)} chance; then it takes ${secondsOf(RECOCK_TICKS)} s to cock again.`,
  ],
  radius: STANDARD_BALL_RADIUS,
  speed: 760,
  maxHealth: 64,
  contactDamage: 14,
  initialAbilityState: { readyAt: FIRST_STING_TICK, stungAt: -1, stungId: '' },
  hooks: {
    onTick: ({ world, self, isPhased, random }) => {
      if (world.tick < self.abilityState.readyAt) return [];
      const target = stingTarget(self, world.balls, isPhased);
      if (target === undefined || random() >= STRIKE_CHANCE) return [];
      const dx = target.position.x - self.position.x;
      const dy = target.position.y - self.position.y;
      return [
        {
          kind: 'setAbilityState',
          state: {
            readyAt: world.tick + RECOCK_TICKS + Math.floor(random() * RECOCK_JITTER_TICKS),
            stungAt: world.tick,
            stungId: target.id,
          },
        },
        { kind: 'damage', targetId: target.id, amount: STING },
        {
          kind: 'steer',
          targetId: target.id,
          toward: { x: target.position.x + dx * 4, y: target.position.y + dy * 4 },
          share: FLING,
        },
      ];
    },
  },
});
