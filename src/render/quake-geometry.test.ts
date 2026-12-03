import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { getDefinition } from '../sim/definitions.ts';
import { step } from '../sim/step.ts';
import type { WorldState } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { JOLT_TICKS, quakeJoltOf } from './ball-designs/quake.ts';
import {
  HEAVE_START,
  heaveReachOf,
  QUAKE_RING_ALPHA,
  quakeRingAlpha,
  QUAKE_RINGS,
  quakeRingsOf,
} from './zone-geometry.ts';

describe("the Quake's charge (ADR 0100 addendum, Quake B)", () => {
  it('gathers its rings from the edge to the centre, all three arriving on the strike', () => {
    expect(quakeRingsOf(0, false)).toStrictEqual([...QUAKE_RINGS]);
    expect(quakeRingsOf(0.5, false)).toStrictEqual(QUAKE_RINGS.map((share) => share / 2));
    expect(quakeRingsOf(1, false).every((share) => share === 0)).toBe(true);
    expect(quakeRingAlpha(0)).toBe(QUAKE_RING_ALPHA);
    expect(quakeRingAlpha(1)).toBeCloseTo(0.9, 9);
  });

  it('holds the rings still with reduced motion, only brightening', () => {
    expect(quakeRingsOf(0.1, true)).toStrictEqual(quakeRingsOf(0.9, true));
    expect(quakeRingAlpha(0.9)).toBeGreaterThan(quakeRingAlpha(0.1));
  });

  it('heaves out to the edge and never past it; still, it sits at the edge', () => {
    expect(heaveReachOf(1, false)).toBe(HEAVE_START);
    expect(heaveReachOf(0, false)).toBe(1);
    for (let strength = 0; strength <= 1; strength += 0.05) {
      expect(heaveReachOf(strength, false)).toBeLessThanOrEqual(1);
      expect(heaveReachOf(strength, true)).toBe(1);
    }
  });
});

describe("the Quake's jolt", () => {
  // A whole match of Quake against a Brawler: every shockwave's strike jolts its Quake that tick.
  const play = (): { strikes: number; jolted: number; calm: number } => {
    let world: WorldState = createWorld(7, [
      getDefinition(BALL_LOOKUP, 'quake'),
      getDefinition(BALL_LOOKUP, 'brawler'),
    ]);
    const quakeId = world.balls[0]?.id;
    let strikes = 0;
    let jolted = 0;
    let calm = 0;
    for (let tick = 0; tick < 60 * 40 && world.match.status === 'running'; tick++) {
      const result = step(world, BALL_LOOKUP);
      world = result.world;
      const quake = world.balls.find((ball) => ball.id === quakeId);
      if (quake === undefined) break;
      const struck = result.events.some(
        (event) => event.type === 'zoneStruck' && event.ownerId === quakeId,
      );
      const jolt = quakeJoltOf(quake, world.tick, false);
      if (struck) {
        strikes++;
        if (jolt === 1) jolted++;
      } else if (jolt === 0) calm++;
    }
    return { strikes, jolted, calm };
  };

  it('jolts on the tick each shockwave strikes, read from the state alone', () => {
    const { strikes, jolted, calm } = play();
    expect(strikes).toBeGreaterThan(3);
    expect(jolted).toBe(strikes);
    expect(calm).toBeGreaterThan(0);
  });

  it('never jolts with reduced motion or before its first shockwave', () => {
    const [quake] = createWorld(1, [
      getDefinition(BALL_LOOKUP, 'quake'),
      getDefinition(BALL_LOOKUP, 'brawler'),
    ]).balls;
    if (quake === undefined) throw new Error('expected a ball');
    expect(quakeJoltOf(quake, 0, false)).toBe(0);
    const struck = { ...quake, abilityState: { readyTick: 300 } };
    expect(quakeJoltOf(struck, 300, false)).toBe(1);
    expect(quakeJoltOf(struck, 300, true)).toBe(0);
    expect(quakeJoltOf(struck, 300 + JOLT_TICKS, false)).toBe(0);
  });
});
