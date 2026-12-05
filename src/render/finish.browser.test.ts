// The finishing rings as drawn (finish.ts, ADR 0007 addendum of 2026-11-30): a real knockout by the
// Banshee's wail and by Ra's flare, drawn on a canvas through its finish. At the knockout's moment
// the ring drawn round the killer reaches the ball's edge, and before it the ring is short of it;
// with reduced motion the ring is at its full reach at once. Every ball's finishing kind and the
// timing alone: finish.slow.test.ts.
import { describe, expect, it } from 'vitest';
import { TICK_MS } from '../app/fixed-step.ts';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import type { BallState, WorldState } from '../sim/types.ts';
import { BALL_DESIGNS } from './ball-designs/index.ts';
import { drawWorld, NO_EFFECTS } from './draw.ts';
import { useDesigns } from './looks.ts';
import { finishedWorld, finishOf, leadTicksOf } from './finish.ts';
import { abilityKnockout, edgeFrom } from './finish-support.ts';

/** The largest arc drawn round `killer` in a drawing of `world`, on a real canvas. */
function ringOf(world: WorldState, killer: BallState, reducedMotion: boolean): number {
  const canvas = document.createElement('canvas');
  canvas.width = 500;
  canvas.height = 500;
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('No 2D context');
  let largest = 0;
  const arc = ctx.arc.bind(ctx);
  ctx.arc = (x, y, radius, start, end, counterclockwise) => {
    if (x === killer.position.x && y === killer.position.y) largest = Math.max(largest, radius);
    arc(x, y, radius, start, end, counterclockwise);
  };
  drawWorld(
    ctx,
    world,
    BALL_LOOKUP,
    { canvasPixels: 500, cssPixels: 500 },
    {
      ...NO_EFFECTS,
      reducedMotion,
    },
  );
  return largest;
}

// Drawn with every design, as the game draws once they have come (looks.ts).
useDesigns(BALL_DESIGNS);

describe('a finishing ring as drawn', () => {
  it.each(['banshee', 'ra'])(
    '%s: reaches the ball at the knockout’s moment, not before',
    (id) => {
      const found = abilityKnockout(id);
      if (found === undefined) throw new Error(`No knockout by ${id}’s ability`);
      const { previous, result, killer, victim } = found;
      const lead = leadTicksOf(result, false);
      const finish = finishOf(previous, result, 0, lead * TICK_MS);
      if (finish === undefined) throw new Error('No finish');
      const edge = edgeFrom(killer, victim);
      const at = (ms: number, reduced = false) =>
        ringOf(finishedWorld(result.world, finish, ms), killer, reduced);
      expect(at(finish.landMs - TICK_MS), 'a tick before the moment').toBeLessThan(edge);
      expect(at(finish.landMs), 'at the moment').toBeGreaterThanOrEqual(edge);
      // Frozen on the knockout's tick, as before, the ring never left the ball.
      expect(at(0)).toBeLessThan(edge);
      expect(at(0, true), 'reduced motion: at full reach at once').toBeGreaterThanOrEqual(edge);
    },
    30_000,
  );
});
