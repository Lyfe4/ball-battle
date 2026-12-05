import { STANDARD_BALL_RADIUS } from '../constants.ts';
import { defineBall } from '../define-ball.ts';
import { sideOf } from '../side.ts';
import type { AbilityAction, DamageVia } from '../types.ts';
import { percentOf, secondsOf } from './how-it-works.ts';
import { nearestEnemy } from './targeting.ts';

export type MoleState = Readonly<{
  /** The tick it may next dive. */
  nextDig: number;
  /** While digging: the tick it must come up. */
  surfaceBy: number;
  digging: boolean;
  /** The tick it last burst up (-1 before any), and whom it hit. Read by its look only. */
  burstAt: number;
  struck: readonly string[];
}>;

/** Ticks from one dive to the next. */
export const DIG_EVERY_TICKS = 300;
/** The longest it stays under before it bursts up anyway. */
export const DIG_TICKS = 60;
/** Its speed under ground, as a share of its own. */
export const DIG_SPEED_SHARE = 1.2;
/** It dives only when its nearest enemy is at least this far, centre to centre. */
export const DIG_FROM = 450;
/** It bursts up once its centre is this close past its enemy's edge. */
export const UNDER_REACH = 20;
/** What its burst deals to every enemy whose edge is within BURST_REACH of its edge. */
export const BURST = 12;
export const BURST_REACH = 45;
/** Area hits (strikes, shockwaves, bombs, fire, snares) land at this share while it is under. */
export const GROUND_SHARE = 0.35;
/** It may first dive from this tick. */
export const FIRST_DIG_TICK = 75;
/** Each next dive comes up to this many ticks late, by the match's seed, so two Moles never dig together. */
export const DIG_JITTER_TICKS = 30;

/** Whether a hit comes through the ground: an area hit's strike or a burning patch's pulse. */
function isGroundHit(via: DamageVia | 'contact'): boolean {
  return via === 'zone' || via === 'zonePulse';
}

/**
 * The Mole (ADR 0105): when its nearest enemy is far, it dives and tunnels at it as a moving mound.
 * Under ground it is phased (ADR 0049: bumps and shots pass over it, though it is still aimed at),
 * and area hits land at GROUND_SHARE. Once under its enemy, or when it must come up, it bursts up:
 * BURST to every enemy beside it.
 */
export const mole = defineBall<MoleState>({
  id: 'mole',
  name: 'Mole',
  description: 'Tunnels at a far enemy and bursts up beside it.',
  color: '#9b7360',
  ability: { name: 'Burrow', shownBy: { kind: 'hookDamage', hook: 'onTick' }, tipOn: 'self' },
  howItWorks: [
    `Every ${secondsOf(DIG_EVERY_TICKS)} s, if its enemy is ${String(DIG_FROM)} or more away, it tunnels at it for up to ${secondsOf(DIG_TICKS)} s, then bursts up for ${String(BURST)} to every enemy beside it.`,
    `Under ground, bumps and shots pass over it, and area hits land at ${percentOf(GROUND_SHARE)}.`,
  ],
  radius: STANDARD_BALL_RADIUS,
  speed: 760,
  maxHealth: 59,
  contactDamage: 16,
  initialAbilityState: {
    nextDig: FIRST_DIG_TICK,
    surfaceBy: 0,
    digging: false,
    burstAt: -1,
    struck: [],
  },
  cruiseSpeed: (state, stats) => (state.digging ? stats.speed * DIG_SPEED_SHARE : stats.speed),
  phasedOf: (self) => self.abilityState.digging,
  incomingDamageOf: (self, amount, _tick, via) =>
    self.abilityState.digging && isGroundHit(via) ? amount * GROUND_SHARE : amount,
  hooks: {
    onTick: ({ world, self, stats, isPhased, random }) => {
      const s = self.abilityState;
      const tick = world.tick;
      if (!s.digging) {
        const foe = nearestEnemy(self, world.balls);
        if (tick < s.nextDig || foe === undefined) return [];
        const fx = foe.position.x - self.position.x;
        const fy = foe.position.y - self.position.y;
        if (fx * fx + fy * fy < DIG_FROM * DIG_FROM) return [];
        const nextDig = tick + DIG_EVERY_TICKS + Math.floor(random() * DIG_JITTER_TICKS);
        return [
          {
            kind: 'setAbilityState',
            state: { ...s, digging: true, surfaceBy: tick + DIG_TICKS, nextDig },
          },
        ];
      }
      const target = nearestEnemy(self, world.balls);
      const dx = target === undefined ? 0 : target.position.x - self.position.x;
      const dy = target === undefined ? 0 : target.position.y - self.position.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const under = target !== undefined && distance <= target.radius + UNDER_REACH;
      if (!under && tick < s.surfaceBy) {
        if (distance === 0) return [];
        const speed = stats.speed * DIG_SPEED_SHARE;
        return [
          {
            kind: 'setVelocity',
            velocity: { x: (dx / distance) * speed, y: (dy / distance) * speed },
          },
        ];
      }
      const hits: AbilityAction<MoleState>[] = [];
      const struck: string[] = [];
      for (const ball of world.balls) {
        if (sideOf(ball) === sideOf(self) || ball.health <= 0 || isPhased(ball)) continue;
        const bx = ball.position.x - self.position.x;
        const by = ball.position.y - self.position.y;
        const gap = Math.sqrt(bx * bx + by * by) - ball.radius - self.radius;
        if (gap > BURST_REACH) continue;
        struck.push(ball.id);
        hits.push({ kind: 'damage', targetId: ball.id, amount: BURST });
      }
      return [
        { kind: 'setAbilityState', state: { ...s, digging: false, burstAt: tick, struck } },
        ...hits,
      ];
    },
  },
});
