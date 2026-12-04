import { describe, expect, it, vi } from 'vitest';
import { BALL_LOOKUP, BALLS } from '../sim/balls/index.ts';
import { createLazySeriesScreens } from './series-lazy.ts';
import type { SeriesScreens, SeriesScreensHost } from './series.ts';

/** The page's two places for the series. */
function roots() {
  const setup = document.createElement('section');
  setup.hidden = true;
  const panel = document.createElement('section');
  return { setup, play: { panel, exit: document.createElement('button') } };
}

/** A host whose storage holds nothing and whose moves are recorded. */
function host() {
  const items = new Map<string, string>();
  const storage = () => ({
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  });
  const go = vi.fn();
  return { page: { go, storage } as unknown as SeriesScreensHost, go };
}

/** Screens that record what the stand-in hands on. */
function realScreens() {
  const forget = vi.fn();
  const setupVisible = vi.fn();
  const playVisible = vi.fn();
  const screens = {
    setup: { setVisible: setupVisible },
    play: { setVisible: playVisible, isPlaying: () => true },
    held: () => undefined,
    forget,
  } as unknown as SeriesScreens;
  return { screens, forget, setupVisible, playVisible };
}

describe('the series screens before their chunk', () => {
  it('are ready once the chunk is here, with what was asked of them meanwhile', async () => {
    const real = realScreens();
    const places = roots();
    const lazy = createLazySeriesScreens(places, BALLS, BALL_LOOKUP, host().page, () =>
      Promise.resolve({ createSeriesScreens: () => real.screens }),
    );
    expect(places.setup.dataset['chunk']).toBe('coming');
    expect(lazy.play.isPlaying()).toBe(false);
    lazy.setup.setVisible(true);
    expect(places.setup.hidden).toBe(false);
    lazy.forget();
    expect(lazy.held()).toBeUndefined();

    await lazy.ready();
    expect(lazy.ready()).toBeUndefined();
    expect(places.setup.dataset['chunk']).toBeUndefined();
    expect(real.forget).toHaveBeenCalledOnce();
    expect(real.setupVisible).toHaveBeenCalledWith(true);
    expect(real.playVisible).toHaveBeenCalledWith(false);
    expect(lazy.play.isPlaying()).toBe(true);
  });

  it('ask for the chunk again after it failed to load', async () => {
    const real = realScreens();
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ createSeriesScreens: () => real.screens });
    const lazy = createLazySeriesScreens(roots(), BALLS, BALL_LOOKUP, host().page, load);
    await lazy.ready();
    expect(load).toHaveBeenCalledOnce();
    await lazy.ready();
    expect(load).toHaveBeenCalledTimes(2);
    expect(lazy.ready()).toBeUndefined();
  });

  it('resume to the series screen, which then waits for its code', () => {
    const { page, go } = host();
    const lazy = createLazySeriesScreens(
      roots(),
      BALLS,
      BALL_LOOKUP,
      page,
      () => new Promise(() => undefined),
    );
    lazy.resume();
    expect(go).toHaveBeenCalledOnce();
    const params = new URLSearchParams();
    const write = go.mock.calls[0]?.[0] as (url: URLSearchParams) => void;
    write(params);
    expect(params.get('mode')).not.toBeNull();
  });
});
