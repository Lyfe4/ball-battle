import { describe, expect, it } from 'vitest';
import { BURN_EVERY_TICKS, CATCH_TICKS, PATCH_RADIUS, PATCH_TICKS } from '../sim/balls/inferno.ts';
import { tonguesOf } from './fire-tongues.ts';

const zone = (id: string) => ({
  id,
  ownerId: 'a',
  position: { x: 500, y: 400 },
  radius: PATCH_RADIUS,
  damage: 3,
  spawnTick: 100,
  strikeTick: 100 + CATCH_TICKS,
  endTick: 100 + CATCH_TICKS + PATCH_TICKS,
  pulseEveryTicks: BURN_EVERY_TICKS,
});

const burning = Array.from({ length: PATCH_TICKS }, (_, index) => 100 + CATCH_TICKS + index);

describe("the Inferno's fire patches (ADR 0100 addendum)", () => {
  it('keeps every flame of the ring, base and tip, inside the zone it shows, at every tick of its life', () => {
    for (const id of ['zone-1', 'zone-7', 'zone-42']) {
      const patch = zone(id);
      for (const tick of burning) {
        for (const still of [false, true]) {
          for (const flame of tonguesOf(patch, tick, still)) {
            const dx = flame.x - patch.position.x;
            const tip = flame.y - flame.height - patch.position.y;
            expect(Math.hypot(dx + flame.lean, tip)).toBeLessThanOrEqual(patch.radius);
            // The flame's widest (1.1 of its half-width either side) and lowest (0.95 below).
            const below = flame.y + flame.base * 0.95 - patch.position.y;
            const side = Math.abs(dx) + flame.base * 1.1;
            expect(Math.hypot(side, below)).toBeLessThanOrEqual(patch.radius);
          }
        }
      }
    }
  });

  it('burns lower as the patch burns out', () => {
    const patch = zone('zone-3');
    const tallest = (tick: number) =>
      Math.max(...tonguesOf(patch, tick, true).map((t) => t.height));
    expect(tallest(burning.at(-1) ?? 0)).toBeLessThan(tallest(burning[0] ?? 0));
  });

  it('flickers while moving; with reduced motion it only burns lower', () => {
    const patch = zone('zone-5');
    const heights = (tick: number, still: boolean) =>
      tonguesOf(patch, tick, still).map((t) => t.height);
    const [first] = burning;
    if (first === undefined) throw new Error('expected a tick');
    // Between burns (no glow), three ticks apart: the flicker steps, the still flame doesn't.
    const calm = first + 8;
    expect(heights(calm + 3, false)).not.toEqual(heights(calm, false));
    // Still, each tongue only ever burns lower: no step back up.
    const later = heights(calm + 3, true);
    heights(calm, true).forEach((height, index) => {
      expect(later[index]).toBeLessThanOrEqual(height);
    });
  });
});
