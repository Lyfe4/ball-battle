import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { getDefinition } from '../sim/definitions.ts';
import type { SimEvent, WorldState } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { cannonsFired, createPuffs, moleBursts, swapsMade } from './puffs.ts';
import { theme } from './theme.ts';

const worldOf = (a: string, b: string): WorldState =>
  createWorld(1, [getDefinition(BALL_LOOKUP, a), getDefinition(BALL_LOOKUP, b)]);

const fired = (ownerId: string): SimEvent => ({
  type: 'projectileFired',
  tick: 90,
  projectileId: 'projectile-0',
  ownerId,
  position: { x: 300, y: 420 },
  velocity: { x: 0, y: 480 },
});

const turned: SimEvent = {
  type: 'hitTurned',
  tick: 90,
  ballId: 'ball-0',
  attackerId: 'ball-1',
  via: 'projectile',
  from: { x: 200, y: 500 },
  to: { x: 800, y: 500 },
};

/** A Mole (ball-0) a tick before and on the tick it bursts up, at its place then. */
function burst(wasDigging: boolean): { previous: WorldState; next: WorldState } {
  const base = worldOf('mole', 'archer');
  const [mole, other] = base.balls;
  if (mole === undefined || other === undefined) throw new Error('two balls');
  const state = (digging: boolean, burstAt: number) => ({ ...mole.abilityState, digging, burstAt });
  const previous = {
    ...base,
    tick: 119,
    balls: [{ ...mole, abilityState: state(wasDigging, -1) }, other],
  };
  const up = { ...mole, position: { x: 640, y: 380 }, abilityState: state(false, 120) };
  return { previous, next: { ...base, tick: 120, balls: [up, other] } };
}

describe('court puffs (ADR 0105)', () => {
  it('puffs smoke where each Pirate cannonball left the ship, along its way', () => {
    const pirate = worldOf('pirate', 'archer');
    expect(cannonsFired([fired('ball-0')], pirate)).toStrictEqual([
      { point: { x: 300, y: 420 }, way: { x: 0, y: 1 } },
    ]);
    // Another ball's shot is not a broadside.
    expect(cannonsFired([fired('ball-1')], pirate)).toStrictEqual([]);
  });

  it('shows a swap from where the Trickster stood to where it went', () => {
    expect(swapsMade([turned])).toStrictEqual([{ from: turned.from, to: turned.to }]);
    expect(swapsMade([fired('ball-0')])).toStrictEqual([]);
  });

  it('throws earth where a Mole came up, only on the tick it burst out of the ground', () => {
    const up = burst(true);
    expect(moleBursts(up.previous, up.next)).toStrictEqual([{ point: { x: 640, y: 380 } }]);
    const neverDown = burst(false);
    expect(moleBursts(neverDown.previous, neverDown.next)).toStrictEqual([]);
  });

  it('keeps each puff for its own time, then lets it go', () => {
    const puffs = createPuffs();
    const { previous, next } = burst(true);
    const events = [fired('ball-1'), turned];
    puffs.apply(events, previous, next, 1000);
    expect(puffs.frame(1000).swaps).toHaveLength(1);
    expect(puffs.frame(1000).earth).toHaveLength(1);
    expect(puffs.frame(1000 + theme.swapMs / 2).swaps[0]?.progress).toBeCloseTo(0.5, 9);
    expect(puffs.isActive(1000 + theme.earthMs - 1)).toBe(true);
    expect(puffs.isActive(1000 + Math.max(theme.earthMs, theme.swapMs))).toBe(false);
    puffs.apply(events, previous, next, 2000);
    puffs.reset();
    expect(puffs.isActive(2000)).toBe(false);
  });
});
