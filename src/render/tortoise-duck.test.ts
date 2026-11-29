import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { theme } from './theme.ts';
import { DUCK_MS, HOLD_FROM, duckPose, duckProgress, duckStartOnHit } from './tortoise-duck.ts';

const at = (ms: number): number => ms / DUCK_MS;

describe('the Tortoise’s duck', () => {
  it('snaps in, holds, then pops back out, the flash only at the start', () => {
    expect(duckPose(undefined, false)).toStrictEqual({ peek: 1, flash: 0 });
    expect(duckPose(0, false)).toStrictEqual({ peek: 1, flash: 1 });
    expect(duckPose(at(theme.tortoiseTuckMs), false).peek).toBe(0);
    expect(duckPose(at(theme.tortoiseTuckMs + theme.tortoiseHoldMs - 1), false).peek).toBe(0);
    expect(duckPose(at(theme.tortoiseFlashMs), false).flash).toBe(0);
    const popping = duckPose(at(DUCK_MS - theme.tortoisePopMs / 2), false).peek;
    expect(popping).toBeGreaterThan(0);
    expect(popping).toBeLessThan(1);
    expect(duckProgress(0, DUCK_MS)).toBeUndefined();
  });

  it('holds tucked, with no second flash, when hits come faster than the duck', () => {
    // A second hit while it snaps in and flashes changes nothing.
    expect(duckStartOnHit(1000, 1000 + theme.tortoiseTuckMs / 2)).toBe(1000);
    // A hit while it holds or pops out puts it back at its hold: tucked, the flash over.
    for (const later of [theme.tortoiseFlashMs + 20, DUCK_MS - 40]) {
      const start = duckStartOnHit(1000, 1000 + later);
      const t = duckProgress(start, 1000 + later);
      expect(t).toBeCloseTo(HOLD_FROM);
      expect(duckPose(t, false)).toStrictEqual({ peek: 0, flash: 0 });
    }
    // Once the duck is over, the next hit starts a new one.
    expect(duckStartOnHit(1000, 1000 + DUCK_MS)).toBe(1000 + DUCK_MS);
    expect(duckStartOnHit(undefined, 5)).toBe(5);
  });

  it('under reduced motion stays tucked with the rim for the whole duck, never moving', () => {
    for (const t of [0, 0.3, 0.6, 0.95])
      expect(duckPose(t, true)).toStrictEqual({ peek: 0, flash: 1 });
  });

  it('takes its timings from the motion tokens', () => {
    const tokens = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
    const token = (name: string): number =>
      Number(new RegExp(`--motion-${name}: (\\d+)ms`).exec(tokens)?.[1]);
    expect(theme.tortoiseTuckMs).toBe(token('press'));
    expect(theme.tortoiseFlashMs).toBe(token('quick'));
    expect(theme.tortoisePopMs).toBe(token('base'));
    expect(DUCK_MS).toBe(token('drain'));
  });
});
