import { STANDARD_BALL_RADIUS, TICK_RATE } from '../constants.ts';
import { defineBall } from '../define-ball.ts';
import { secondsOf } from './how-it-works.ts';
import { nearestTarget } from './targeting.ts';

export type PirateState = Readonly<{
  /** The tick its cannons are loaded again. */
  loadedAt: number;
  /** The tick it last fired a broadside (-1 before any). Read by its look only. */
  firedAt: number;
}>;

/** Ticks to reload after a broadside. */
export const RELOAD_TICKS = 420;
/** What each cannonball deals. */
export const CANNON = 30;
/** A cannonball's speed, world units a second: heavy and slow. */
export const CANNON_SPEED = 480;
/** How far a cannonball flies before it drops: a broadside is a close shot. */
export const CANNON_RANGE = 360;
export const CANNON_RADIUS = 16;
/** It fires only at a target within this distance, centre to centre. */
export const BROADSIDE_WITHIN = 220;
/**
 * It fires once its target is abeam: the cosine of the angle between its heading and its target
 * is at most this either way (within about 25 degrees of straight out of a side).
 */
export const ABEAM = 0.42;
/** Its cannons are first loaded on this tick. */
export const FIRST_LOAD_TICK = 60;

const CANNON_LIFETIME_TICKS = Math.round((CANNON_RANGE / CANNON_SPEED) * TICK_RATE);

/**
 * The Pirate (ADR 0105): a tough ship with broadsides. It never aims. Loaded, it waits until its
 * target is close and abeam, out of either side, then fires a broadside: one slow, heavy cannonball
 * straight out of each side at once, square to its heading, that drops after a short flight. A ball
 * that comes at it head-on or from behind, or keeps its distance, is never shot; one that runs
 * alongside it takes the broadside.
 */
export const pirate = defineBall<PirateState>({
  id: 'pirate',
  name: 'Pirate',
  description: 'A tough ship: broadsides at whatever comes alongside.',
  color: '#2a8a9a',
  ability: { name: 'Broadside', shownBy: { kind: 'projectileFired' }, tipOn: 'self' },
  howItWorks: [
    `When an enemy is within ${String(BROADSIDE_WITHIN)} and out to one side, it fires a broadside: a slow cannonball shot for ${String(CANNON)} straight out of each side at once.`,
    `It never shoots ahead, behind or far, and takes ${secondsOf(RELOAD_TICKS)} s to reload.`,
  ],
  radius: STANDARD_BALL_RADIUS,
  speed: 750,
  maxHealth: 68,
  contactDamage: 14,
  initialAbilityState: { loadedAt: FIRST_LOAD_TICK, firedAt: -1 },
  hooks: {
    onTick: ({ world, self, aimPointOf }) => {
      if (world.tick < self.abilityState.loadedAt) return [];
      const target = nearestTarget(self, world.balls, world.minions, aimPointOf);
      if (target === undefined) return [];
      const vx = self.velocity.x;
      const vy = self.velocity.y;
      const speed = Math.sqrt(vx * vx + vy * vy);
      const dx = target.position.x - self.position.x;
      const dy = target.position.y - self.position.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (speed === 0 || distance === 0 || distance > BROADSIDE_WITHIN) return [];
      const cos = (vx * dx + vy * dy) / (speed * distance);
      if (cos > ABEAM || cos < -ABEAM) return [];
      const hx = vx / speed;
      const hy = vy / speed;
      const shot = (sx: number, sy: number) =>
        ({
          kind: 'spawnProjectile',
          velocity: { x: sx * CANNON_SPEED, y: sy * CANNON_SPEED },
          radius: CANNON_RADIUS,
          damage: CANNON,
          lifetimeTicks: CANNON_LIFETIME_TICKS,
        }) as const;
      return [
        shot(-hy, hx),
        shot(hy, -hx),
        {
          kind: 'setAbilityState',
          state: { loadedAt: world.tick + RELOAD_TICKS, firedAt: world.tick },
        },
      ];
    },
  },
});
