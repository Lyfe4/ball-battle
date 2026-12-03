import { describe, expect, it } from 'vitest';
import { CHARGE_TICKS, COOLDOWN_TICKS, sniper } from '../../sim/balls/sniper.ts';
import type { BallState } from '../../sim/types.ts';
import { createWorld } from '../../sim/world.ts';
import { theme } from '../theme.ts';
import { sniperLookOf } from './sniper.ts';

const ball = (abilityState: BallState['abilityState']): BallState => {
  const [first] = createWorld(1, [sniper, sniper]).balls;
  if (first === undefined) throw new Error('expected a ball');
  return { ...first, abilityState };
};

describe("the Sniper's scope (ADR 0100 addendum)", () => {
  it('fills its ring over the reload, from the shot to the next lock', () => {
    const shotAt = 200;
    const next = { nextChargeTick: shotAt + COOLDOWN_TICKS, charge: null };
    expect(sniperLookOf(ball(next), shotAt).reload).toBe(0);
    expect(sniperLookOf(ball(next), shotAt + COOLDOWN_TICKS / 2).reload).toBeCloseTo(0.5, 9);
    expect(sniperLookOf(ball(next), shotAt + COOLDOWN_TICKS).reload).toBe(1);
    // Waiting for a target past its time: still full.
    expect(sniperLookOf(ball(next), shotAt + COOLDOWN_TICKS + 40).reload).toBe(1);
  });

  it('flashes on the shot and fades over sniperFlashTicks, never before the first shot', () => {
    const next = { nextChargeTick: 200 + COOLDOWN_TICKS, charge: null };
    expect(sniperLookOf(ball(next), 200).flash).toBe(1);
    expect(sniperLookOf(ball(next), 200 + theme.sniperFlashTicks).flash).toBe(0);
    expect(sniperLookOf(ball({ nextChargeTick: 60, charge: null }), 0).flash).toBe(0);
  });

  it('reads a lock from its charge, 0 just locked to 1 on the shot', () => {
    const charge = { fireTick: 300, aim: { x: 1, y: 0 } };
    const locked = ball({ nextChargeTick: 0, charge });
    expect(sniperLookOf(locked, 300 - CHARGE_TICKS).lock).toBe(0);
    expect(sniperLookOf(locked, 300).lock).toBe(1);
    expect(sniperLookOf(ball({ nextChargeTick: 0, charge: null }), 300).lock).toBeUndefined();
  });
});
