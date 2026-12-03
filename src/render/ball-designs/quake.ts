import type { BallState } from '../../sim/types.ts';
import { theme } from '../theme.ts';
import type { BallDesign, Painter } from './types.ts';
import { TAU } from '../circle.ts';

/**
 * How hard the strata jolt on `tick`: 1 on a shockwave's strike, falling to 0 over JOLT_TICKS;
 * 0 otherwise and with reduced motion. Read from the state: the next shockwave is ready on the
 * tick the last one strikes (both 12 ticks after the bounce), so `readyTick` is the strike's tick.
 */
/** The strata jolt for this many ticks from the strike, shaken by these shares of r. */
export const JOLT_TICKS = 10;
const JOLT_X = 0.07;
const JOLT_Y = 0.1;

export function quakeJoltOf(ball: BallState, tick: number, still: boolean): number {
  const ready = ball.abilityState['readyTick'];
  if (still || typeof ready !== 'number' || ready <= 0) return 0;
  const since = tick - ready;
  if (since < 0 || since >= JOLT_TICKS) return 0;
  // A short shake that dies away: down-right, then back past rest, every other two ticks.
  return (1 - since / JOLT_TICKS) * (since & 2 ? -0.6 : 1);
}

/** The fault: a jagged line from top to bottom, as [x, y] fractions of r. */
const FAULT: readonly (readonly [number, number])[] = [
  [0.05, -1],
  [0.05, -0.84],
  [-0.07, -0.3],
  [0.07, 0.18],
  [-0.05, 0.84],
  [-0.05, 1],
];
/** Rock layers on the left of the fault, as [top, height] fractions of r; heavier at small size. */
const STRATA: readonly (readonly [number, number])[] = [
  [-0.42, 0.2],
  [0.04, 0.2],
];
const SIMPLE_STRATA: readonly (readonly [number, number])[] = [
  [-0.44, 0.25],
  [0.04, 0.25],
];
/** How far the layers on the right of the fault have slipped down, as a fraction of r. */
const SLIP = 0.24;
/** The layers stay inside this circle, so the ball's round outline is kept. */
const INSET = 0.86;

/** The half of the ball on one side of the fault, as a clip path. */
function clipSide(p: Painter, r: number, side: -1 | 1): void {
  p.beginPath();
  p.moveTo(side * r, -r);
  for (const [x, y] of FAULT) p.lineTo(x * r, y * r);
  p.lineTo(side * r, r);
  p.closePath();
  p.clip();
}

/**
 * Two rock strata in the dark accent, broken by a jagged fault line where the right side has
 * slipped down, like a cross-section after a quake. (Three thin layers read as a menu icon.) At
 * small size the layers and the fault are heavier. On each shockwave's strike the strata jolt
 * (quakeJoltOf), inside the ball's own circle.
 */
export const quakeDesign: BallDesign = {
  facing: 'none',
  strike: 'shockwave',
  draw(p, { ball, radius: r, accent, simple, tick, still }) {
    const strata = simple ? SIMPLE_STRATA : STRATA;
    const jolt = quakeJoltOf(ball, tick, still === true);
    const dx = JOLT_X * r * jolt;
    const dy = JOLT_Y * r * jolt;
    p.fillStyle = accent;
    for (const side of [-1, 1] as const) {
      const slip = side === 1 ? SLIP * r : 0;
      p.save();
      p.beginPath();
      p.arc(0, 0, INSET * r, 0, TAU);
      p.clip();
      p.translate(dx, dy);
      clipSide(p, r, side);
      p.beginPath();
      for (const [top, height] of strata) p.rect(-r, top * r + slip, 2 * r, height * r);
      p.fill();
      p.restore();
    }

    p.strokeStyle = accent;
    p.lineWidth = r * theme.markLine * (simple ? 1.4 : 1);
    p.lineJoin = 'round';
    p.lineCap = 'round';
    p.beginPath();
    FAULT.slice(1, -1).forEach(([x, y], index) => {
      if (index === 0) p.moveTo(x * r + dx, y * r + dy);
      else p.lineTo(x * r + dx, y * r + dy);
    });
    p.stroke();
  },
};
