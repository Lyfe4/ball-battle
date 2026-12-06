import { describe, expect, it } from 'vitest';
import { loadPlanAhead, PLAN_AHEAD_STORAGE_KEY, savePlanAhead } from './plan-ahead.ts';

function memory() {
  const store = new Map<string, string>();
  return {
    store,
    storage: () => ({
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    }),
  };
}

describe('the plan-ahead fold', () => {
  it('starts open on a desktop and closed on a phone until the player chooses', () => {
    const { storage } = memory();
    expect(loadPlanAhead(storage, true)).toBe(true);
    expect(loadPlanAhead(storage, false)).toBe(false);
  });

  it('stays as the player left it, on any layout', () => {
    const { storage, store } = memory();
    savePlanAhead(storage, true);
    expect(store.get(PLAN_AHEAD_STORAGE_KEY)).toBe('open');
    expect(loadPlanAhead(storage, false)).toBe(true);
    savePlanAhead(storage, false);
    expect(loadPlanAhead(storage, true)).toBe(false);
  });

  it('falls back to the default when storage throws', () => {
    const broken = () => {
      throw new Error('blocked');
    };
    expect(loadPlanAhead(broken, true)).toBe(true);
    expect(() => {
      savePlanAhead(broken, true);
    }).not.toThrow();
  });
});
