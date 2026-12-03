import { describe, expect, it } from 'vitest';
import type { DamageEvent } from '../sim/types.ts';
import { createEffects, HEAL_MS, SPARK_MS, STRIKE_MS } from './effects.ts';
import { HIT_LOOK } from './hits.ts';
import { theme } from './theme.ts';

/** A solid hit's flash (15 damage): its peak, and how long it lasts. */
const SOLID = HIT_LOOK.solid;
const FLASH_MS = SOLID.flashMs;

const hit: DamageEvent = {
  type: 'damage',
  tick: 10,
  targetId: 'ball-1',
  sourceId: 'ball-0',
  cause: 'contact',
  amount: 15,
  healthAfter: 70,
  // Not head-on, so its flash is its tier's alone (hits.ts).
  multiplier: 0.6,
  survivedLethal: false,
};

describe('effects', () => {
  it("flashes a damaged ball at its tier's strength, holds it, then fades to nothing", () => {
    const effects = createEffects();
    effects.apply([hit], 1000);
    expect(effects.flash('ball-1', 1000)).toBe(SOLID.flash);
    expect(effects.flash('ball-1', 1000 + FLASH_MS * 0.29)).toBe(SOLID.flash);
    expect(effects.flash('ball-1', 1000 + FLASH_MS * 0.65)).toBeCloseTo(SOLID.flash / 2, 9);
    expect(effects.flash('ball-1', 1000 + FLASH_MS)).toBe(0);
    expect(effects.flash('ball-0', 1000)).toBe(0);
  });

  it('reports whether anything is still animating', () => {
    const effects = createEffects();
    expect(effects.isActive(0)).toBe(false);
    effects.apply([hit], 0);
    expect(effects.isActive(FLASH_MS - 1)).toBe(true);
    // The health ghost outlasts the flash: it holds, then drains.
    const ghostEnd = theme.ghostHoldMs + theme.ghostDrainMs;
    expect(effects.isActive(ghostEnd - 1)).toBe(true);
    expect(effects.isActive(ghostEnd)).toBe(false);
  });

  it('restarts the flash on a new hit and ignores other events', () => {
    const effects = createEffects();
    effects.apply([hit], 0);
    effects.apply(
      [{ type: 'matchEnded', tick: 11, result: { kind: 'draw' }, reason: 'knockout' }, hit],
      FLASH_MS,
    );
    expect(effects.flash('ball-1', FLASH_MS)).toBe(SOLID.flash);
  });

  it('clears everything on reset', () => {
    const effects = createEffects();
    effects.apply([hit], 0);
    effects.reset();
    expect(effects.flash('ball-1', 0)).toBe(0);
  });

  it('pulses a healed ball and fades it out', () => {
    const effects = createEffects();
    effects.apply(
      [
        {
          type: 'healed',
          tick: 3,
          ballId: 'ball-0',
          sourceId: 'ball-0',
          amount: 7,
          healthAfter: 50,
        },
      ],
      0,
    );
    expect(effects.heal('ball-0', 0)).toBe(1);
    expect(effects.flash('ball-0', 0)).toBe(0);
    expect(effects.isActive(HEAL_MS - 1)).toBe(true);
    expect(effects.heal('ball-0', HEAL_MS)).toBe(0);
    expect(effects.isActive(HEAL_MS)).toBe(false);
  });

  it('shows a crunch where a minion was shot down, then drops it', () => {
    const effects = createEffects();
    effects.apply(
      [
        {
          type: 'minionDestroyed',
          tick: 5,
          minionId: 'minion-0',
          ownerId: 'ball-0',
          position: { x: 300, y: 400 },
          reason: 'projectile',
        },
      ],
      0,
    );
    expect(effects.sparks(0)).toStrictEqual([{ point: { x: 300, y: 400 }, strength: 1 }]);
    expect(effects.sparks(SPARK_MS / 2)[0]?.strength).toBeCloseTo(0.5, 9);
    expect(effects.isActive(SPARK_MS - 1)).toBe(true);
    expect(effects.sparks(SPARK_MS)).toStrictEqual([]);
    expect(effects.isActive(SPARK_MS)).toBe(false);
  });

  it("gives a shot that hits a ball no amber spark: its sparks are the hit's own (hits.ts)", () => {
    const effects = createEffects();
    effects.apply(
      [
        {
          type: 'projectileHit',
          tick: 5,
          projectileId: 'projectile-0',
          ownerId: 'ball-0',
          targetId: 'ball-1',
          point: { x: 300, y: 400 },
          amount: 10,
        },
        { ...hit, cause: 'ability', amount: 10, via: 'projectile' },
      ],
      0,
    );
    expect(effects.sparks(0)).toStrictEqual([]);
    expect(effects.hits(0).sparks).toHaveLength(1);
    expect(effects.hits(0).sparks[0]?.spark.origin).toStrictEqual({ x: 300, y: 400 });
  });

  it('shows a strike for every zone that struck, hit or miss, then drops it', () => {
    const effects = createEffects();
    const struck = (zoneId: string, hitIds: readonly string[]) =>
      ({
        type: 'zoneStruck',
        tick: 50,
        zoneId,
        ownerId: 'ball-0',
        position: { x: 200, y: 300 },
        radius: 170,
        hitIds,
      }) as const;
    effects.apply([struck('zone-0', ['ball-1']), struck('zone-1', [])], 0);
    expect(effects.strikes(0)).toStrictEqual([
      {
        zoneId: 'zone-0',
        ownerId: 'ball-0',
        position: { x: 200, y: 300 },
        radius: 170,
        hit: true,
        strength: 1,
      },
      {
        zoneId: 'zone-1',
        ownerId: 'ball-0',
        position: { x: 200, y: 300 },
        radius: 170,
        hit: false,
        strength: 1,
      },
    ]);
    expect(effects.strikes(STRIKE_MS / 2)[0]?.strength).toBeCloseTo(0.5, 9);
    expect(effects.isActive(STRIKE_MS - 1)).toBe(true);
    expect(effects.strikes(STRIKE_MS)).toStrictEqual([]);
    expect(effects.isActive(STRIKE_MS)).toBe(false);

    effects.apply([struck('zone-2', [])], 0);
    effects.reset();
    expect(effects.strikes(0)).toStrictEqual([]);
  });
});
