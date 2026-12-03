// Pure helpers that turn ability state into design state. No canvas, so they are unit tested.
import { nearestTarget } from '../../sim/balls/targeting.ts';
import { copyPosition, mirageStateOf } from '../../sim/balls/mirage.ts';
import { ARENA_SIZE } from '../../sim/constants.ts';
import type { MinionState } from '../../sim/minions/types.ts';
import type { BallState, Vec2 } from '../../sim/types.ts';
import { theme } from '../theme.ts';
import { clamp01 } from '../curves.ts';

/** How far a cooldown that ends on `nextTick` has recharged by `tick`, from 0 to 1. */
export function chargeFraction(nextTick: number, tick: number, cooldown: number): number {
  if (cooldown <= 0) return 1;
  return clamp01(1 - (nextTick - tick) / cooldown);
}

/** Speedster gauge bars lit: one per whole stack, never negative. */
export function streakCount(stacks: number): number {
  return Math.max(0, Math.floor(stacks));
}

/** Berserker cracks open: one per whole hit of rage stored, from none up to `maxRage`. */
export function rageCrackCount(rage: number, maxRage: number): number {
  return Math.min(maxRage, Math.max(0, Math.floor(rage)));
}

/** True when a ball this many CSS pixels in radius should use its simplified design. */
export function useSimpleDesign(radiusCssPx: number): boolean {
  return radiusCssPx < theme.simpleDesignBelowPx;
}

/**
 * Brightness of the Storm's bolt, 0 to 1: rises with the charge, then flickers in the last stretch
 * before a strike, stepped by sim tick so a replay flickers the same way.
 */
export function stormFlicker(fraction: number, tick: number): number {
  const level = theme.stormBoltMinAlpha + (1 - theme.stormBoltMinAlpha) * fraction;
  if (fraction < theme.stormFlickerFrom || fraction >= 1) return level;
  const dim = Math.floor(tick / theme.stormFlickerTicks) % 2 === 1;
  return dim ? level * theme.stormFlickerDim : level;
}

/** Unit vector of a velocity, or undefined when the ball is not moving. */
export function velocityHeading(velocity: Vec2): Vec2 | undefined {
  const length = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
  return length === 0 ? undefined : { x: velocity.x / length, y: velocity.y / length };
}

/**
 * Unit vector towards what the ball's aimed attack would pick (the nearest enemy ball or minion,
 * ADR 0026; a Mirage's copy while it shows), or undefined if there is none (or it overlaps).
 */
export function aimHeading(
  self: BallState,
  balls: readonly BallState[],
  minions: readonly MinionState[] = [],
  size = ARENA_SIZE,
): Vec2 | undefined {
  const target = nearestTarget(self, balls, minions, (ball) => {
    // Aimed at a Mirage, it turns to the copy, as its shot will (ADR 0077).
    const mirage = mirageStateOf(ball);
    return mirage?.copyOn === true ? copyPosition(ball.position, mirage, size) : ball.position;
  });
  if (target === undefined) return undefined;
  return velocityHeading({
    x: target.position.x - self.position.x,
    y: target.position.y - self.position.y,
  });
}
