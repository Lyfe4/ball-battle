// The Mole under ground (2026-12-06): an uneven mound of rubble, its body's edge lumpy but still
// roughly round and inside an icon's padding (12% of r), the plain circle above ground; solid,
// never see-through; nothing of the mole poking out; and the same drawing, scaled, at every size.
import { describe, expect, it } from 'vitest';
import { mole } from '../../../sim/balls/mole.ts';
import type { BallState } from '../../../sim/types.ts';
import { createWorld } from '../../../sim/world.ts';
import { record } from '../test-support.ts';
import type { DesignView, Painter } from '../types.ts';
import { moleDesign } from './mole.ts';

function view(radius: number, simple: boolean, digging: boolean, still = false): DesignView {
  const [ball] = createWorld(1, [mole, mole]).balls;
  if (ball === undefined) throw new Error('expected a ball');
  const abilityState = { ...(ball.abilityState as object), digging };
  const shown: BallState = { ...ball, abilityState };
  return {
    ball: shown,
    radius,
    base: mole.color,
    accent: '#111111',
    tick: 600,
    heading: undefined,
    heal: 0,
    simple,
    shotsOut: 0,
    minionsOut: 0,
    ...(still ? { still } : {}),
  };
}

/** Every point the body's outline passes through or bends towards, as distances from the centre in r. */
function outlineReaches(shown: DesignView): number[] {
  const reach: number[] = [];
  const at = (...xy: number[]) => {
    for (let i = 0; i + 1 < xy.length; i += 2) {
      reach.push(Math.hypot(xy[i] ?? 0, xy[i + 1] ?? 0) / shown.radius);
    }
  };
  const painter = {
    moveTo: at,
    lineTo: at,
    quadraticCurveTo: at,
    arc: (x: number, y: number, radius: number) => {
      reach.push((Math.hypot(x, y) + radius) / shown.radius);
    },
    closePath: () => undefined,
  } as unknown as Painter;
  moleDesign.outline?.(painter, shown);
  return reach;
}

describe('the Mole under ground is a mound of rubble', () => {
  for (const simple of [false, true]) {
    it(`has a lumpy edge, still roughly round (${simple ? 'phone' : 'full'} detail)`, () => {
      const reach = outlineReaches(view(40, simple, true));
      expect(Math.max(...reach)).toBeLessThanOrEqual(1.12);
      expect(Math.min(...reach)).toBeGreaterThanOrEqual(0.88);
      // Lumpy: its edge comes in and out by a tenth of r or more, never a clean circle.
      expect(Math.max(...reach) - Math.min(...reach)).toBeGreaterThanOrEqual(0.1);
    });
  }

  it('above ground keeps the plain circle', () => {
    expect(outlineReaches(view(40, false, false))).toStrictEqual([1]);
  });

  it('is solid: every fill at least three quarters opaque', () => {
    const fills = record(moleDesign, view(40, false, true))
      .filter((call) => call.startsWith('fill('))
      .map((call) => Number(/,([\d.]+)\)$/.exec(call)?.[1]));
    expect(Math.min(...fills)).toBeGreaterThanOrEqual(0.75);
    // The body of the mound, its first fill, is whole.
    expect(fills[0]).toBe(1);
  });

  it('shows nothing of the mole: no claw tips in the crack, at either detail, moving or still', () => {
    for (const simple of [false, true]) {
      for (const still of [false, true]) {
        const calls = record(moleDesign, view(40, simple, true, still));
        expect(calls.filter((call) => call.toLowerCase().includes('#f6efe0'))).toStrictEqual([]);
      }
    }
  });

  it('draws the same, scaled, at every size, and holds still under reduced motion', () => {
    for (const simple of [false, true]) {
      expect(record(moleDesign, view(60, simple, true))).toStrictEqual(
        record(moleDesign, view(20, simple, true)),
      );
    }
    const still = (tick: number) => record(moleDesign, { ...view(40, false, true, true), tick });
    expect(still(600)).toStrictEqual(still(660));
  });
});
