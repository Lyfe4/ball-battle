import { describe, expect, it } from 'vitest';
import { applyActions, sceneOf } from './abilities/apply-actions.ts';
import { ARENA_SIZE } from './constants.ts';
import { defineBall } from './define-ball.ts';
import { indexDefinitions } from './definitions.ts';
import { step } from './step.ts';
import { red, withBalls } from './test-support.ts';
import { swapPlaces } from './trick.ts';
import type { AbilityAction, BallState, SimEvent, WorldState } from './types.ts';
import { createWorld } from './world.ts';

type TurnerState = Readonly<{ readyAt: number; turnedAt: number }>;

/** A test-only ball that turns any ability hit once its charge is ready (as the Trickster will). */
const turner = defineBall<TurnerState>({
  id: 'turner',
  name: 'Turner',
  description: 'Test fixture: turns a hit while charged.',
  color: '#b8407f',
  radius: 50,
  speed: 700,
  maxHealth: 60,
  contactDamage: 20,
  initialAbilityState: { readyAt: 100, turnedAt: -1 },
  hooks: {},
  turnHitOf: (self, hit) =>
    hit.tick < self.abilityState.readyAt
      ? undefined
      : { readyAt: hit.tick + 600, turnedAt: hit.tick },
});

/** A test-only attacker whose own defence halves every hit, so a turned hit is seen to go through it. */
const halver = defineBall({
  id: 'halver',
  name: 'Halver',
  description: 'Test fixture: takes half of every hit.',
  color: '#ef4444',
  radius: 50,
  speed: 700,
  maxHealth: 80,
  contactDamage: 15,
  initialAbilityState: {},
  hooks: {},
  incomingDamageOf: (_self, amount) => amount / 2,
});

const lookup = indexDefinitions([turner, halver, red]);
// ball-0 turns hits, ball-1 attacks.
const start = withBalls(createWorld(3, [turner, red]), [
  { position: { x: 200, y: 500 } },
  { position: { x: 800, y: 500 } },
]);

function hit(balls: readonly BallState[], tick: number, extra: Partial<AbilityAction> = {}) {
  const action = { kind: 'damage', targetId: 'ball-0', amount: 12, ...extra } as AbilityAction;
  return applyActions(sceneOf(balls), 'ball-1', [action], lookup, tick, ARENA_SIZE, 'projectile');
}

function stepFor(world: WorldState, ticks: number): { world: WorldState; events: SimEvent[] } {
  let current = world;
  const events: SimEvent[] = [];
  for (let i = 0; i < ticks; i++) {
    const next = step(current, lookup);
    events.push(...next.events);
    current = next.world;
  }
  return { world: current, events };
}

describe('a turned hit (turnHitOf, ADR 0104)', () => {
  it('while charged, swaps the two and lands the hit on the attacker, whole', () => {
    const { balls, events } = hit(start.balls, 100);
    const [self, attacker] = balls;
    expect(self?.position).toStrictEqual({ x: 800, y: 500 });
    expect(attacker?.position).toStrictEqual({ x: 200, y: 500 });
    expect(self?.health).toBe(60);
    expect(attacker?.health).toBe(red.maxHealth - 12);
    expect(events.map((event) => event.type)).toStrictEqual(['hitTurned', 'damage']);
    expect(events[0]).toMatchObject({
      ballId: 'ball-0',
      attackerId: 'ball-1',
      via: 'projectile',
      from: { x: 200, y: 500 },
      to: { x: 800, y: 500 },
    });
    expect(events[1]).toMatchObject({ targetId: 'ball-1', sourceId: 'ball-0', via: 'projectile' });
    expect(self?.abilityState).toStrictEqual({ readyAt: 700, turnedAt: 100 });
  });

  it('keeps each ball its own heading as they swap', () => {
    const moving = withBalls(start, [
      { velocity: { x: 0, y: 300 } },
      { velocity: { x: -400, y: 0 } },
    ]);
    const { balls } = hit(moving.balls, 100);
    expect(balls[0]?.velocity).toStrictEqual({ x: 0, y: 300 });
    expect(balls[1]?.velocity).toStrictEqual({ x: -400, y: 0 });
  });

  it("lands the turned hit through the attacker's own defence", () => {
    const world = withBalls(createWorld(3, [turner, halver]), [
      { position: { x: 200, y: 500 } },
      { position: { x: 800, y: 500 } },
    ]);
    const { balls } = hit(world.balls, 100);
    expect(balls[1]?.health).toBe(halver.maxHealth - 6);
  });

  it('takes the hit itself before it is charged', () => {
    const { balls, events } = hit(start.balls, 99);
    expect(balls[0]?.health).toBe(60 - 12);
    expect(balls[0]?.position).toStrictEqual({ x: 200, y: 500 });
    expect(events.map((event) => event.type)).toStrictEqual(['damage']);
  });

  it('spends the charge: a second hit in the same tick lands on it', () => {
    const first = hit(start.balls, 100);
    const second = hit(first.balls, 100);
    expect(second.balls[0]?.health).toBe(60 - 12);
    expect(second.balls[1]?.health).toBe(red.maxHealth - 12);
  });

  it('never turns an unblockable hit (the Banshee’s wail)', () => {
    const { balls, events } = hit(start.balls, 100, { unblockable: true });
    expect(balls[0]?.health).toBe(60 - 12);
    expect(balls[0]?.abilityState).toStrictEqual({ readyAt: 100, turnedAt: -1 });
    expect(events.some((event) => event.type === 'hitTurned')).toBe(false);
  });

  it('never turns a turned hit again: two charged turners, the hit lands on the attacker', () => {
    const mirror = withBalls(createWorld(3, [turner, turner]), [
      { position: { x: 200, y: 500 } },
      { position: { x: 800, y: 500 } },
    ]);
    const { balls, events } = hit(mirror.balls, 100);
    expect(events.filter((event) => event.type === 'hitTurned')).toHaveLength(1);
    expect(balls[0]?.health).toBe(60);
    expect(balls[1]?.health).toBe(60 - 12);
    // The attacker's own charge is untouched: it was never asked.
    expect(balls[1]?.abilityState).toStrictEqual({ readyAt: 100, turnedAt: -1 });
  });

  it('never turns a bump: a charged turner bumped head-on takes it and keeps its charge', () => {
    const facing = withBalls(start, [
      {
        position: { x: 470, y: 500 },
        velocity: { x: 300, y: 0 },
        abilityState: { readyAt: 0, turnedAt: -1 },
      },
      { position: { x: 530, y: 500 }, velocity: { x: -300, y: 0 } },
    ]);
    const { world, events } = stepFor(facing, 5);
    expect(events.some((event) => event.type === 'damage' && event.targetId === 'ball-0')).toBe(
      true,
    );
    expect(events.some((event) => event.type === 'hitTurned')).toBe(false);
    expect(world.balls[0]?.abilityState).toStrictEqual({ readyAt: 0, turnedAt: -1 });
  });

  it('turns a real shot in flight: the shooter takes its own shot', () => {
    type ShooterState = Readonly<{ fired: boolean }>;
    const shooter = defineBall<ShooterState>({
      id: 'shooter',
      name: 'Shooter',
      description: 'Test fixture: fires one shot to its left at once.',
      color: '#ef4444',
      radius: 50,
      speed: 700,
      maxHealth: 80,
      contactDamage: 15,
      initialAbilityState: { fired: false },
      hooks: {
        onTick: ({ self }) =>
          self.abilityState.fired
            ? []
            : [
                {
                  kind: 'spawnProjectile',
                  velocity: { x: -900, y: 0 },
                  radius: 10,
                  damage: 9,
                  lifetimeTicks: 60,
                },
                { kind: 'setAbilityState', state: { fired: true } },
              ],
      },
    });
    const shotLookup = indexDefinitions([turner, shooter]);
    const world = withBalls(createWorld(3, [turner, shooter]), [
      {
        position: { x: 300, y: 500 },
        velocity: { x: 0, y: 0 },
        abilityState: { readyAt: 0, turnedAt: -1 },
      },
      { position: { x: 700, y: 500 }, velocity: { x: 0, y: 1 } },
    ]);
    let current = world;
    const events: SimEvent[] = [];
    for (let i = 0; i < 60; i++) {
      const next = step(current, shotLookup);
      events.push(...next.events);
      current = next.world;
    }
    const turned = events.find((event) => event.type === 'hitTurned');
    expect(turned).toMatchObject({ ballId: 'ball-0', attackerId: 'ball-1', via: 'projectile' });
    expect(events).toContainEqual(
      expect.objectContaining({
        type: 'damage',
        targetId: 'ball-1',
        sourceId: 'ball-0',
        amount: 9,
      }),
    );
    expect(current.balls[0]?.health).toBe(60);
  });
});

describe('swapPlaces', () => {
  it('keeps each ball inside the arena by its own radius', () => {
    const small = { ...start.balls[0], position: { x: 30, y: 30 }, radius: 30 } as BallState;
    const big = { ...start.balls[1], position: { x: 500, y: 500 }, radius: 90 } as BallState;
    const [movedSmall, movedBig] = swapPlaces(small, big, ARENA_SIZE);
    expect(movedSmall.position).toStrictEqual({ x: 500, y: 500 });
    expect(movedBig.position).toStrictEqual({ x: 90, y: 90 });
  });
});
