// Where a hit's sparks start, through whole matches (spark-start.ts, ADR 0100 addendum on hit
// effects v3): a shot's or a bite's on its line of travel and out of the far side of the ball, a
// bump's on the line through both centres, each within a pixel of the phone court.
import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { ARENA_SIZE, DT } from '../sim/constants.ts';
import { getDefinition } from '../sim/definitions.ts';
import { step } from '../sim/step.ts';
import type { Hit } from './hits.ts';
import { hitsOf } from './hits.ts';
import { createWorld } from '../sim/world.ts';

const only = (hits: readonly Hit[], targetId: string): Hit => {
  const hit = hits.find((one) => one.targetId === targetId);
  if (hit === undefined) throw new Error(`no hit on ${targetId}`);
  return hit;
};

describe('where sparks start, through whole matches', () => {
  it('starts every shot’s and bite’s sparks on its line of travel, past the ball’s centre', () => {
    // A pixel on the phone court (343 px across ARENA_SIZE), in world units.
    const pixel = ARENA_SIZE / 343;
    for (const [a, b] of [
      ['archer', 'brawler'],
      ['sniper', 'spartan'],
      ['spartan', 'berserker'],
      ['boomerang', 'brawler'],
      ['sniper', 'balloon'],
      ['necromancer', 'brawler'],
    ] as const) {
      let state = createWorld(3, [getDefinition(BALL_LOOKUP, a), getDefinition(BALL_LOOKUP, b)]);
      let shots = 0;
      while (state.match.status === 'running') {
        const result = step(state, BALL_LOOKUP);
        const { hits } = hitsOf(result.events, state);
        for (const event of result.events) {
          if (event.type !== 'projectileHit' && event.type !== 'minionHit') continue;
          const bumped = result.events.some(
            (other) => other.type === 'collision' && other.ballIds.includes(event.targetId),
          );
          if (bumped || event.amount <= 0) continue;
          const from =
            event.type === 'projectileHit'
              ? state.projectiles.find((one) => one.id === event.projectileId)?.position
              : state.minions.find((one) => one.id === event.minionId)?.position;
          const before = state.balls.find((ball) => ball.id === event.targetId);
          const after = result.world.balls.find((ball) => ball.id === event.targetId);
          const spark = only(hits, event.targetId).spark;
          if (from === undefined || before === undefined || after === undefined) continue;
          if (spark === undefined) throw new Error('a shot with no sparks');
          const length = Math.hypot(event.point.x - from.x, event.point.y - from.y);
          // Struck where it stood (no travel this tick): no line to measure by.
          if (length < 1) continue;
          shots += 1;
          const way = {
            x: (event.point.x - from.x) / length,
            y: (event.point.y - from.y) / length,
          };
          const ox = spark.origin.x - event.point.x;
          const oy = spark.origin.y - event.point.y;
          // On the line it travelled, within a pixel...
          expect(Math.abs(ox * way.y - oy * way.x)).toBeLessThan(pixel);
          // ...and on along it past the ball's centre (about where it was as it struck), the far side.
          // The sim sweeps both together over the tick: as far into it as the shot had come.
          const shot =
            event.type === 'projectileHit'
              ? state.projectiles.find((one) => one.id === event.projectileId)
              : state.minions.find((one) => one.id === event.minionId);
          if (shot === undefined) continue;
          const s = Math.min(1, length / (Math.hypot(shot.velocity.x, shot.velocity.y) * DT));
          const centre = {
            x: before.position.x + (after.position.x - before.position.x) * s,
            y: before.position.y + (after.position.y - before.position.y) * s,
          };
          const past = (spark.origin.x - centre.x) * way.x + (spark.origin.y - centre.y) * way.y;
          // A shot that only grazes it leaves where the line passes closest, the centre's side.
          expect(past).toBeGreaterThan(0 - pixel);
          // ...and no further out than its edge (a shot that grazes it with its own edge only,
          // that much more).
          const fromCentre = Math.hypot(spark.origin.x - centre.x, spark.origin.y - centre.y);
          expect(fromCentre).toBeLessThan(after.radius + shot.radius + pixel);
        }
        state = result.world;
      }
      expect(shots, `${a} against ${b}`).toBeGreaterThan(0);
    }
  });

  it('starts every bump’s sparks on the line through both centres, through whole matches', () => {
    const pixel = ARENA_SIZE / 343;
    let state = createWorld(4, [
      getDefinition(BALL_LOOKUP, 'brawler'),
      getDefinition(BALL_LOOKUP, 'berserker'),
    ]);
    let bumps = 0;
    while (state.match.status === 'running') {
      const result = step(state, BALL_LOOKUP);
      const { hits } = hitsOf(result.events, state);
      for (const event of result.events) {
        if (event.type !== 'collision') continue;
        const [first, second] = event.ballIds.map((id) =>
          result.world.balls.find((ball) => ball.id === id),
        );
        if (first === undefined || second === undefined) continue;
        for (const id of event.ballIds) {
          const spark = hits.find((hit) => hit.targetId === id)?.spark;
          if (spark === undefined) continue;
          // Mirrored back off a wall on purpose (keptOnCourt): off the line by design.
          const near = (at: number) => at < 120 || at > ARENA_SIZE - 120;
          if (near(spark.origin.x) || near(spark.origin.y)) continue;
          bumps += 1;
          // The contact point and normal lie on the line through both centres.
          const { point, normal } = event;
          const ox = spark.origin.x - point.x;
          const oy = spark.origin.y - point.y;
          expect(Math.abs(ox * normal.y - oy * normal.x)).toBeLessThan(pixel);
          const dx = second.position.x - first.position.x;
          const dy = second.position.y - first.position.y;
          const centres = Math.hypot(dx, dy);
          const sx = spark.origin.x - first.position.x;
          const sy = spark.origin.y - first.position.y;
          expect(Math.abs(sx * dy - sy * dx) / centres).toBeLessThan(pixel);
        }
      }
      state = result.world;
    }
    expect(bumps).toBeGreaterThan(0);
  });
});
