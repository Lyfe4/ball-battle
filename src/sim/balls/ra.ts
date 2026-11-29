import { STANDARD_BALL_RADIUS } from '../constants.ts';
import { defineBall } from '../define-ball.ts';
import { sideOf } from '../side.ts';
import type { AbilityAction } from '../types.ts';
import { secondsOf } from './how-it-works.ts';

export type RaState = Readonly<{
  /**
   * The tick its charge last started from: Fight! (-1 until its first start is drawn), its last
   * flare, or the last hit it took (a little later, drawn from the match's seed).
   */
  calmFrom: number;
  /** The tick of its last flare (-1 before the first). */
  flaredAt: number;
  /** The balls its last flare hit. Read by its look only. */
  struck: readonly string[];
  /** The tick a hit last cut its charge short, and how full it was (0-1). Read by its look only. */
  lostAt: number;
  lost: number;
}>;

/** Ticks it must go unhurt to flare (5.5 s). */
export const CHARGE_TICKS = 330;
/** World units past its edge that its flare reaches, edge to edge. */
export const FLARE_REACH = 500;
/** What its flare deals to every enemy ball in reach: under the Storm's strike. */
export const FLARE_DAMAGE = 38;
/** At most this many ticks late, drawn from the match's seed, each charge starts. */
export const CHARGE_JITTER_TICKS = 30;

/** Its look's fields at the start, which never change a fight. */
const LOOK = { struck: [], lostAt: -1, lost: 0 } as const;

/**
 * Ra (ADR 0095): it charges while nothing hurts it; after CHARGE_TICKS unhurt it flares, and every
 * enemy ball whose edge is within FLARE_REACH of its edge takes FLARE_DAMAGE and is turned
 * straight away from it. Any hit it takes (bump, shot, poison) starts the charge again. Each start
 * comes up to CHARGE_JITTER_TICKS late, drawn from the match's seed (ADR 0003), so two Ras never
 * flare on the same tick. A phased ball is not touched.
 */
export const ra = defineBall<RaState>({
  id: 'ra',
  name: 'Ra',
  description: 'Left unhurt it charges, then flares, burning and throwing back all around it.',
  color: '#f59e0b',
  ability: { name: 'Solar Flare', shownBy: { kind: 'hookDamage', hook: 'onTick' }, tipOn: 'self' },
  howItWorks: [
    `Left unhurt for ${secondsOf(CHARGE_TICKS)} s, its rays all lit, it flares: ${String(FLARE_DAMAGE)} to every ball near it, thrown back.`,
    'Any hit it takes, even poison, puts the charge back to nothing.',
  ],
  radius: STANDARD_BALL_RADIUS,
  speed: 760,
  maxHealth: 57,
  contactDamage: 24,
  initialAbilityState: { calmFrom: -1, flaredAt: -1, ...LOOK },
  hooks: {
    onTick: ({ world, self, isPhased, random }) => {
      if (self.abilityState.calmFrom < 0) {
        const calmFrom = Math.floor(random() * CHARGE_JITTER_TICKS);
        return [{ kind: 'setAbilityState', state: { calmFrom, flaredAt: -1, ...LOOK } }];
      }
      if (world.tick - self.abilityState.calmFrom < CHARGE_TICKS) return [];
      const actions: AbilityAction<RaState>[] = [];
      const struck: string[] = [];
      for (const ball of world.balls) {
        if (sideOf(ball) === sideOf(self) || ball.health <= 0 || isPhased(ball)) continue;
        const dx = ball.position.x - self.position.x;
        const dy = ball.position.y - self.position.y;
        const gap = Math.sqrt(dx * dx + dy * dy) - ball.radius - self.radius;
        if (gap > FLARE_REACH) continue;
        struck.push(ball.id);
        actions.push({ kind: 'damage', targetId: ball.id, amount: FLARE_DAMAGE });
        actions.push({
          kind: 'steer',
          targetId: ball.id,
          toward: { x: ball.position.x + dx * 4, y: ball.position.y + dy * 4 },
          share: 1,
        });
      }
      return [
        {
          kind: 'setAbilityState',
          state: { ...self.abilityState, calmFrom: world.tick, flaredAt: world.tick, struck },
        },
        ...actions,
      ];
    },
    onDamageTaken: ({ world, self, amount, random }) =>
      amount > 0
        ? [
            {
              kind: 'setAbilityState',
              state: {
                ...self.abilityState,
                calmFrom: world.tick + Math.floor(random() * CHARGE_JITTER_TICKS),
                lostAt: world.tick,
                lost: Math.min(
                  1,
                  Math.max(0, (world.tick - self.abilityState.calmFrom) / CHARGE_TICKS),
                ),
              },
            },
          ]
        : [],
  },
});
