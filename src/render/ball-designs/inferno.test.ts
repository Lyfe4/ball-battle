import { describe, expect, it } from 'vitest';
import { DROP_EVERY_TICKS } from '../../sim/balls/inferno.ts';
import { dropBuild } from './inferno.ts';

describe("the Inferno's heart (ADR 0100 addendum)", () => {
  it('swells from a drop toward the next, then starts again', () => {
    const at = 10 * DROP_EVERY_TICKS;
    expect(dropBuild(at)).toBe(0);
    expect(dropBuild(at + DROP_EVERY_TICKS / 2)).toBeCloseTo(0.5, 9);
    expect(dropBuild(at + DROP_EVERY_TICKS - 1)).toBeGreaterThan(0.95);
    expect(dropBuild(at + DROP_EVERY_TICKS)).toBe(0);
  });
});
