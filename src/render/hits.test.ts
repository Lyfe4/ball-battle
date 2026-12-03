import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { getDefinition } from '../sim/definitions.ts';
import { step } from '../sim/step.ts';
import type { DamageEvent, SimEvent, WorldState } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import {
  ghostAlphaOf,
  hitFlash,
  hitsOf,
  hitSquash,
  HIT_LOOK,
  keptOnCourt,
  sparkSegments,
  tierOf,
  type Hit,
} from './hits.ts';

const collision: SimEvent = {
  type: 'collision',
  tick: 10,
  ballIds: ['ball-0', 'ball-1'],
  point: { x: 500, y: 500 },
  normal: { x: 1, y: 0 },
  impulse: 800,
};

const damage = (
  sourceId: string,
  targetId: string,
  amount: number,
  more: Partial<DamageEvent> = {},
): DamageEvent => ({
  type: 'damage',
  tick: 10,
  targetId,
  sourceId,
  cause: 'contact',
  amount,
  healthAfter: 50,
  multiplier: 0.6,
  survivedLethal: false,
  ...more,
});

const world = (): WorldState =>
  createWorld(1, [getDefinition(BALL_LOOKUP, 'archer'), getDefinition(BALL_LOOKUP, 'brawler')]);

const only = (hits: readonly Hit[], targetId: string): Hit => {
  const hit = hits.find((one) => one.targetId === targetId);
  if (hit === undefined) throw new Error(`no hit on ${targetId}`);
  return hit;
};

describe('a hit by how much it dealt (hit effects v3)', () => {
  it('is light under 10, solid to 19, heavy from 20', () => {
    expect(tierOf(9.9)).toBe('light');
    expect(tierOf(10)).toBe('solid');
    expect(tierOf(19.9)).toBe('solid');
    expect(tierOf(20)).toBe('heavy');
  });

  it('flashes brighter and longer for a bigger hit, holding before it fades', () => {
    const flash = (tier: Hit['tier'], at: number) => hitFlash({ tier, emphasis: false }, at);
    expect(flash('light', 0)).toBeLessThan(flash('solid', 0));
    expect(flash('solid', 0)).toBeLessThan(flash('heavy', 0));
    expect(flash('light', HIT_LOOK.light.flashMs)).toBe(0);
    expect(flash('heavy', HIT_LOOK.light.flashMs)).toBeGreaterThan(0);
    expect(flash('solid', HIT_LOOK.solid.flashMs * 0.25)).toBe(flash('solid', 0));
  });

  it('flashes a head-on bump a little brighter and longer, whatever its tier', () => {
    const plain = { tier: 'light', emphasis: false } as const;
    const headOn = { tier: 'light', emphasis: true } as const;
    expect(hitFlash(headOn, 0)).toBeGreaterThan(hitFlash(plain, 0));
    expect(hitFlash(headOn, 0) - hitFlash(plain, 0)).toBeLessThanOrEqual(0.15 + 1e-9);
    expect(hitFlash(headOn, HIT_LOOK.light.flashMs)).toBeGreaterThan(0);
  });

  it("turns the bar's lost chunk white, then a little paler as it drains", () => {
    expect(ghostAlphaOf(0)).toBe(1);
    expect(ghostAlphaOf(200)).toBeLessThan(1);
    expect(ghostAlphaOf(600)).toBeLessThan(ghostAlphaOf(200));
  });
});

describe('a bump', () => {
  it('pushes each ball away from the other and throws sparks off its far side, in the hitter’s colour', () => {
    const { hits } = hitsOf([
      collision,
      damage('ball-0', 'ball-1', 14),
      damage('ball-1', 'ball-0', 6),
    ]);
    const hit = only(hits, 'ball-1');
    expect(hit.normal).toStrictEqual({ x: 1, y: 0 });
    expect(hit.sourceId).toBe('ball-0');
    expect(hit.tier).toBe('solid');
    // From the contact point, out through the ball it hit (radius 50 with no world given).
    expect(hit.spark).toStrictEqual({ origin: { x: 595, y: 500 }, dir: { x: 1, y: 0 } });
    const back = only(hits, 'ball-0');
    expect(back.normal).toStrictEqual({ x: -1, y: 0 });
    expect(back.spark?.origin).toStrictEqual({ x: 405, y: 500 });
    expect(back.tier).toBe('light');
  });

  it('throws the sparks of a ball pinned on a wall along the wall, where they can be seen', () => {
    const wall = { ...collision, point: { x: 860, y: 500 }, normal: { x: 1, y: 0 } };
    const spark = only(hitsOf([wall, damage('ball-0', 'ball-1', 24)]).hits, 'ball-1').spark;
    // From 955, 45 short of the wall at 1000: along it and a little off it, never into it.
    expect(spark?.origin).toStrictEqual({ x: 955, y: 500 });
    expect(spark?.dir.x).toBeLessThan(0);
    expect(Math.abs(spark?.dir.y ?? 0)).toBeGreaterThan(0.9);
    // Past a wall, it starts mirrored back onto the court.
    const past = keptOnCourt({ origin: { x: 1045, y: 500 }, dir: { x: 0.6, y: -0.8 } });
    expect(past.origin).toStrictEqual({ x: 955, y: 500 });
    expect(past.dir.x).toBeLessThan(0);
    // In the open they fly as they were thrown.
    const open = { origin: { x: 400, y: 600 }, dir: { x: 0.6, y: 0.8 } };
    expect(keptOnCourt(open)).toStrictEqual(open);
  });

  it('squashes with the dent where it touched: the touching side stays put, the far side gives', () => {
    const hit = { tier: 'heavy', normal: { x: 1, y: 0 } } as const;
    let squashed = 0;
    for (let ms = 0; ms < 260; ms += 10) {
      const squash = hitSquash(hit, ms);
      if (squash === undefined) throw new Error('expected a squash');
      // The touching side, a radius back along the push, after scaling and the shift.
      const touching = -1 * squash.along + squash.shift;
      expect(touching).toBeCloseTo(-1, 9);
      if (squash.along < 1) squashed += 1;
    }
    expect(squashed).toBeGreaterThan(0);
    expect(hitSquash(hit, 260)).toBeUndefined();
    expect(hitSquash({ tier: 'heavy', normal: undefined }, 0)).toBeUndefined();
  });

  it('gives a head-on bump the ring and the stronger flash, whatever it dealt; an angled one neither', () => {
    const headOn = hitsOf([collision, damage('ball-0', 'ball-1', 6, { multiplier: 0.9 })]).hits;
    expect(only(headOn, 'ball-1')).toMatchObject({ tier: 'light', emphasis: true, ring: true });
    const angled = hitsOf([collision, damage('ball-0', 'ball-1', 6, { multiplier: 0.89 })]).hits;
    expect(only(angled, 'ball-1')).toMatchObject({ emphasis: false, ring: false });
    const heavy = hitsOf([collision, damage('ball-0', 'ball-1', 22)]).hits;
    expect(only(heavy, 'ball-1')).toMatchObject({ emphasis: false, ring: true });
  });

  it('flashes where a two-way head-on bump met, and only there', () => {
    const both = [
      collision,
      damage('ball-0', 'ball-1', 18, { multiplier: 0.95 }),
      damage('ball-1', 'ball-0', 24, { multiplier: 0.92 }),
    ];
    const met = hitsOf(both);
    expect(met.meets).toStrictEqual([{ x: 500, y: 500 }]);
    expect(met.hits.every((hit) => hit.emphasis && hit.ring)).toBe(true);
    const oneWay = [collision, damage('ball-0', 'ball-1', 18, { multiplier: 0.95 })];
    expect(hitsOf(oneWay).meets).toStrictEqual([]);
    const angledBack = [...oneWay, damage('ball-1', 'ball-0', 9, { multiplier: 0.5 })];
    expect(hitsOf(angledBack).meets).toStrictEqual([]);
  });

  it("leaves a Jouster's lance to its own splinters: no sparks, ring or emphasis", () => {
    const lance = damage('ball-0', 'ball-1', 30, { multiplier: 1, times: 3 });
    const hit = only(hitsOf([collision, lance]).hits, 'ball-1');
    expect(hit).toMatchObject({ spark: undefined, ring: false, emphasis: false, tier: 'heavy' });
    expect(hit.normal).toBeDefined();
  });
});

describe('a shot, a bite and an area hit', () => {
  it('throws a shot’s sparks from the exact point it struck, back the way it came', () => {
    const before = world();
    const shot = {
      id: 'projectile-0',
      ownerId: 'ball-0',
      position: { x: 300, y: 300 },
      velocity: { x: 600, y: 800 },
      radius: 6,
      damage: 11,
      ticksLeft: 30,
    };
    const events: SimEvent[] = [
      {
        type: 'projectileHit',
        tick: 10,
        projectileId: 'projectile-0',
        ownerId: 'ball-0',
        targetId: 'ball-1',
        point: { x: 312.5, y: 316 },
        amount: 11,
      },
      damage('ball-0', 'ball-1', 11, { cause: 'ability', via: 'projectile', multiplier: 1 }),
    ];
    const hit = only(hitsOf(events, { ...before, projectiles: [shot] }).hits, 'ball-1');
    expect(hit.spark?.origin).toStrictEqual({ x: 312.5, y: 316 });
    expect(hit.spark?.dir.x).toBeCloseTo(-0.6, 9);
    expect(hit.spark?.dir.y).toBeCloseTo(-0.8, 9);
    expect(hit).toMatchObject({ normal: undefined, tier: 'solid', sourceId: 'ball-0' });
  });

  it('throws a bite’s sparks from where it bit, straight out of the ball', () => {
    const before = world();
    const target = before.balls[1];
    if (target === undefined) throw new Error('expected two balls');
    const point = { x: target.position.x, y: target.position.y - 55 };
    const events: SimEvent[] = [
      {
        type: 'minionHit',
        tick: 10,
        minionId: 'minion-0',
        ownerId: 'ball-0',
        targetId: target.id,
        point,
        amount: 8,
      },
      damage('ball-0', target.id, 8, { cause: 'ability', via: 'minion', multiplier: 1 }),
    ];
    const hit = only(hitsOf(events, before).hits, target.id);
    expect(hit.spark).toStrictEqual({ origin: point, dir: { x: 0, y: -1 } });
  });

  it('gives an area hit the flash and its chunk only: no squash, sparks or ring', () => {
    const strike = damage('ball-0', 'ball-1', 42, { cause: 'ability', via: 'zone', multiplier: 1 });
    const hit = only(hitsOf([strike]).hits, 'ball-1');
    expect(hit).toMatchObject({ normal: undefined, spark: undefined, ring: false, tier: 'heavy' });
    expect(hitFlash(hit, 0)).toBe(HIT_LOOK.heavy.flash);
  });

  it('never shows a hit that dealt nothing', () => {
    expect(hitsOf([collision, damage('ball-0', 'ball-1', 0)]).hits).toStrictEqual([]);
  });

  it('starts every shot’s sparks at its hit point through whole matches', () => {
    for (const [a, b] of [
      ['archer', 'brawler'],
      ['sniper', 'spartan'],
    ] as const) {
      let state = createWorld(3, [getDefinition(BALL_LOOKUP, a), getDefinition(BALL_LOOKUP, b)]);
      let shots = 0;
      while (state.match.status === 'running') {
        const result = step(state, BALL_LOOKUP);
        const { hits } = hitsOf(result.events, state);
        for (const event of result.events) {
          if (event.type !== 'projectileHit') continue;
          const bumped = result.events.some(
            (other) => other.type === 'collision' && other.ballIds.includes(event.targetId),
          );
          if (bumped || event.amount <= 0) continue;
          shots += 1;
          expect(only(hits, event.targetId).spark?.origin).toStrictEqual(event.point);
        }
        state = result.world;
      }
      expect(shots).toBeGreaterThan(0);
    }
  });
});

describe('sparks as drawn', () => {
  const frame = (progress: number) => ({
    spark: { origin: { x: 500, y: 500 }, dir: { x: 1, y: 0 } },
    tier: 'heavy' as const,
    sourceId: 'ball-0',
    seed: 42,
    progress,
  });

  it('fly out from where they start, one stroke per spark of the tier', () => {
    const early = sparkSegments(frame(0.1), false);
    const late = sparkSegments(frame(0.8), false);
    expect(early).toHaveLength(HIT_LOOK.heavy.sparks);
    const reach = (segments: typeof early) =>
      Math.max(...segments.map(([, head]) => Math.hypot(head.x - 500, head.y - 500)));
    expect(reach(late)).toBeGreaterThan(reach(early));
    // Away from the hitter: every spark heads along the push, give or take its spread.
    for (const [, head] of late) expect(head.x).toBeGreaterThan(500);
  });

  it('hold still with reduced motion', () => {
    const heads = (p: number) => sparkSegments(frame(p), true).map(([, head]) => head);
    expect(heads(0.8)).toStrictEqual(heads(0.1));
  });
});
