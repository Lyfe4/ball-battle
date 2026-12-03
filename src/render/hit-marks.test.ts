import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { getDefinition } from '../sim/definitions.ts';
import { step } from '../sim/step.ts';
import type { SimEvent, WorldState } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { createHitMarks, firedLasersOf, wallEndsOf } from './hit-marks.ts';
import { theme } from './theme.ts';

describe('a miss shows (ADR 0100)', () => {
  const sniperWorld = (): WorldState =>
    createWorld(1, [getDefinition(BALL_LOOKUP, 'sniper'), getDefinition(BALL_LOOKUP, 'brawler')]);

  it('puffs where a shot met the wall, facing out of it, and not when it hit or ran out', () => {
    const world = sniperWorld();
    const shot = {
      id: 'projectile-0',
      ownerId: 'ball-0',
      position: { x: 990, y: 400 },
      velocity: { x: 2400, y: 0 },
      radius: 6,
      damage: 22,
      ticksLeft: 30,
    };
    const previous = { ...world, projectiles: [shot] };
    const expired = (reason: 'wall' | 'lifetime' | 'caught'): SimEvent => ({
      type: 'projectileExpired',
      tick: 11,
      projectileId: 'projectile-0',
      ownerId: 'ball-0',
      reason,
    });
    expect(wallEndsOf([expired('wall')], previous)).toStrictEqual([
      { point: { x: 1000, y: 400 }, normal: { x: -1, y: 0 }, ownerId: 'ball-0' },
    ]);
    expect(wallEndsOf([expired('lifetime')], previous)).toStrictEqual([]);
    expect(wallEndsOf([expired('caught')], previous)).toStrictEqual([]);
  });

  it("holds the Sniper's laser where it was locked when it fires", () => {
    let world = sniperWorld();
    let traced = 0;
    let fired = 0;
    for (let tick = 0; tick < 400; tick++) {
      const result = step(world, BALL_LOOKUP);
      const traces = firedLasersOf(result.events, world);
      fired += result.events.filter(
        (event) => event.type === 'projectileFired' && event.ownerId === 'ball-0',
      ).length;
      for (const trace of traces) {
        traced += 1;
        // From the Sniper's edge to a wall.
        const onWall = [trace.to.x, trace.to.y].some(
          (value) => Math.abs(value) < 1e-6 || Math.abs(value - world.arena.size) < 1e-6,
        );
        expect(onWall).toBe(true);
      }
      world = result.world;
    }
    expect(fired).toBeGreaterThan(0);
    expect(traced).toBe(fired);
  });

  it('keeps every list bounded over whole matches', () => {
    for (const [a, b] of [
      ['sniper', 'speedster'],
      ['archer', 'spartan'],
      ['archer', 'archer'],
    ] as const) {
      const marks = createHitMarks();
      let world = createWorld(8, [getDefinition(BALL_LOOKUP, a), getDefinition(BALL_LOOKUP, b)]);
      let most = 0;
      let seen = 0;
      while (world.match.status === 'running') {
        const result = step(world, BALL_LOOKUP);
        const now = (result.world.tick * 1000) / 60;
        marks.apply(result.events, world, now);
        world = result.world;
        const frame = marks.frame(now);
        const count = frame.puffs.length + frame.traces.length;
        seen += count;
        most = Math.max(most, count);
      }
      expect(seen).toBeGreaterThan(0);
      expect(most).toBeLessThanOrEqual(theme.puffCap + 4);
    }
  });
});
