import { describe, expect, it } from 'vitest';
import { COUNTER_REASONS } from './reasons/index.ts';
import { loadReasons, onReasons, reasonOf, reasonsReady } from './reasons.ts';

describe('the counter map’s reasons, a chunk of their own (ADR 0098)', () => {
  it('has none until the chunk comes, then reads a pair either way round', async () => {
    expect(reasonsReady()).toBe(false);
    let told = 0;
    onReasons(() => {
      told += 1;
    });
    // Asking for one asks for the chunk; the answer waits for it.
    expect(reasonOf('ra', 'bloom')).toBeUndefined();
    await loadReasons();
    expect(reasonsReady()).toBe(true);
    expect(told, 'a waiting screen is told once').toBe(1);
    expect(reasonOf('ra', 'bloom')).toBe(COUNTER_REASONS['ra|bloom']);
    expect(reasonOf('bloom', 'ra')).toBe(COUNTER_REASONS['ra|bloom']);
    expect(reasonOf('ra', 'ra'), 'a mirror has none').toBe('');
    // Once here, a listener runs at once.
    onReasons(() => {
      told += 1;
    });
    expect(told).toBe(2);
  });
});
