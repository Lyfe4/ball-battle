import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { getDefinition } from '../sim/definitions.ts';
import { step } from '../sim/step.ts';
import type { DamageEvent, SimEvent, WorldState } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import {
  bumpsOf,
  burstKindOf,
  burstMsOf,
  createHitMarks,
  firedLasersOf,
  wallEndsOf,
} from './hit-marks.ts';
import { theme } from './theme.ts';

const collision: SimEvent = {
  type: 'collision',
  tick: 10,
  ballIds: ['ball-0', 'ball-1'],
  point: { x: 500, y: 500 },
  normal: { x: 1, y: 0 },
  impulse: 800,
};

const bump = (
  sourceId: string,
  targetId: string,
  multiplier: number,
  more: Partial<DamageEvent> = {},
): DamageEvent => ({
  type: 'damage',
  tick: 10,
  targetId,
  sourceId,
  cause: 'contact',
  amount: Math.round(26 * multiplier),
  healthAfter: 50,
  multiplier,
  survivedLethal: false,
  ...more,
});

describe('a bump says how head-on it was (ADR 0100)', () => {
  it('reads a glance, an angled hit and a head-on hit from the multiplier', () => {
    expect(burstKindOf(0.25)).toBe('glance');
    expect(burstKindOf(0.49)).toBe('glance');
    expect(burstKindOf(0.5)).toBe('angled');
    expect(burstKindOf(0.89)).toBe('angled');
    expect(burstKindOf(0.9)).toBe('headOn');
    expect(burstKindOf(1)).toBe('headOn');
    expect(burstMsOf('glance')).toBeLessThan(burstMsOf('headOn'));
  });

  it('bursts once for each ball hit, pointing into it, and labels a head-on bump once', () => {
    const { bursts, directs } = bumpsOf([
      collision,
      bump('ball-0', 'ball-1', 1),
      bump('ball-1', 'ball-0', 0.3),
    ]);
    expect(bursts.map(({ kind, into }) => [kind, into])).toStrictEqual([
      ['headOn', { x: 1, y: 0 }],
      ['glance', { x: -1, y: 0 }],
    ]);
    expect(directs).toStrictEqual([{ point: { x: 500, y: 500 } }]);
    // Both ways head-on is still one hit: one label.
    const both = bumpsOf([collision, bump('ball-0', 'ball-1', 1), bump('ball-1', 'ball-0', 0.95)]);
    expect(both.bursts).toHaveLength(2);
    expect(both.directs).toHaveLength(1);
  });

  it("leaves a Jouster's lance to its own look, and never labels over its ×3", () => {
    const { bursts, directs } = bumpsOf([
      collision,
      bump('ball-0', 'ball-1', 1, { times: 3 }),
      bump('ball-1', 'ball-0', 1),
    ]);
    expect(bursts).toHaveLength(1);
    expect(directs).toStrictEqual([]);
  });

  it('ignores ability damage and a bump with no contact this tick', () => {
    expect(bumpsOf([bump('ball-0', 'ball-1', 1)]).bursts).toStrictEqual([]);
    const shot = bump('ball-0', 'ball-1', 1, { cause: 'ability', via: 'projectile' });
    expect(bumpsOf([collision, shot]).bursts).toStrictEqual([]);
  });

  it('shows "Direct!" only when asked for (`?direct`)', () => {
    const events = [collision, bump('ball-0', 'ball-1', 1)];
    const world = createWorld(1, [
      getDefinition(BALL_LOOKUP, 'brawler'),
      getDefinition(BALL_LOOKUP, 'brawler'),
    ]);
    const off = createHitMarks({ direct: false });
    off.apply(events, world, 0);
    expect(off.frame(0).directs).toStrictEqual([]);
    expect(off.frame(0).bursts).toHaveLength(1);
    const on = createHitMarks({ direct: true });
    on.apply(events, world, 0);
    expect(on.frame(0).directs).toHaveLength(1);
    expect(on.isActive(theme.directMs - 1)).toBe(true);
    expect(on.isActive(theme.directMs)).toBe(false);
    on.apply(events, world, 0);
    on.reset();
    expect(on.isActive(0)).toBe(false);
  });

  it('caps the bursts however many bumps land at once', () => {
    const marks = createHitMarks({ direct: false });
    const world = createWorld(1, [
      getDefinition(BALL_LOOKUP, 'brawler'),
      getDefinition(BALL_LOOKUP, 'brawler'),
    ]);
    for (let index = 0; index < 40; index++) {
      marks.apply([collision, bump('ball-0', 'ball-1', 0.7)], world, index);
    }
    expect(marks.frame(40).bursts).toHaveLength(theme.burstCap);
  });
});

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
      ['brawler', 'berserker'],
    ] as const) {
      const marks = createHitMarks({ direct: true });
      let world = createWorld(8, [getDefinition(BALL_LOOKUP, a), getDefinition(BALL_LOOKUP, b)]);
      let most = 0;
      let seen = 0;
      while (world.match.status === 'running') {
        const result = step(world, BALL_LOOKUP);
        const now = (result.world.tick * 1000) / 60;
        marks.apply(result.events, world, now);
        world = result.world;
        const frame = marks.frame(now);
        const count =
          frame.bursts.length + frame.directs.length + frame.puffs.length + frame.traces.length;
        seen += count;
        most = Math.max(most, count);
      }
      expect(seen).toBeGreaterThan(0);
      expect(most).toBeLessThanOrEqual(theme.burstCap + theme.puffCap);
    }
  });
});
