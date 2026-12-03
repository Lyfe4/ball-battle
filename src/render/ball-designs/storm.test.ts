import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from '../../sim/balls/index.ts';
import { COOLDOWN_TICKS } from '../../sim/balls/storm.ts';
import { getDefinition } from '../../sim/definitions.ts';
import type { BallState } from '../../sim/types.ts';
import { createWorld } from '../../sim/world.ts';
import { mix } from '../ball-colors.ts';
import { stormLook } from './storm.ts';

const storm = (nextStrikeTick: number): BallState => {
  const world = createWorld(1, [
    getDefinition(BALL_LOOKUP, 'storm'),
    getDefinition(BALL_LOOKUP, 'brawler'),
  ]);
  const [ball] = world.balls;
  if (ball === undefined) throw new Error('expected a ball');
  return { ...ball, abilityState: { nextStrikeTick } };
};

describe("the Storm's thunderhead (ADR 0100 addendum)", () => {
  it('charges from just after a call to its next strike, and flashes only as it calls', () => {
    const next = 300;
    const called = next - COOLDOWN_TICKS;
    expect(stormLook(storm(next), called)).toStrictEqual({ charge: 0, flash: 1 });
    const half = stormLook(storm(next), called + COOLDOWN_TICKS / 2);
    expect(half.charge).toBeCloseTo(0.5, 9);
    expect(half.flash).toBe(0);
    expect(stormLook(storm(next), called + 6).flash).toBeCloseTo(0.5, 9);
    expect(stormLook(storm(next), called + 12).flash).toBe(0);
    expect(stormLook(storm(next), next).charge).toBe(1);
  });

  it('darkens as it charges', () => {
    expect(mix('#cbd5e1', '#1e293b', 0)).toBe('#cbd5e1');
    expect(mix('#cbd5e1', '#1e293b', 1)).toBe('#1e293b');
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
  });
});
