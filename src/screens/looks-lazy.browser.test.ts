// The balls' designs as a chunk (looks-lazy.ts, looks.ts): one story, since the designs are the
// page's once they have come. A load that fails shows the failure notice in every screen's place;
// Try again brings the designs, takes the notice away and draws again, icons drawn meanwhile too.
import { describe, expect, it, vi } from 'vitest';
import type { BallDesign } from '../render/ball-designs/types.ts';
import { designOf, drawWithDesigns, type BallDesigns } from '../render/looks.ts';
import { createLazyLooks, LOOKS_UNLOADED_TEXT } from './looks-lazy.ts';

/** A stage with its HUD and status, as index.html has them. */
function stage(): HTMLElement {
  const root = document.createElement('main');
  const hud = document.createElement('section');
  hud.className = 'hud';
  const status = document.createElement('div');
  status.id = 'hud-status';
  hud.append(status);
  root.append(hud);
  return root;
}

const DESIGN: BallDesign = { facing: 'none', draw: () => undefined };
const DESIGNS: BallDesigns = new Map([['brawler', DESIGN]]);

describe('the balls’ designs as a chunk', () => {
  it('waits for them, says a failed load once, and draws again when they come', async () => {
    const page = stage();
    const landed = vi.fn();
    let attempt = 0;
    const load = vi.fn(() => {
      attempt += 1;
      return attempt === 1 ? Promise.reject(new Error('offline')) : Promise.resolve(DESIGNS);
    });
    const icon = vi.fn<(design: BallDesign | undefined) => void>();

    const looks = createLazyLooks(page, landed, load);
    expect(page.dataset['looks']).toBe('coming');
    // Before they come: drawn plain (unseen), and drawn again once they do.
    drawWithDesigns(() => {
      icon(designOf('brawler'));
    });
    expect(icon).toHaveBeenLastCalledWith(undefined);

    // The first ask fails: the notice stands in for every screen.
    await looks.ready();
    expect(page.dataset['looks']).toBe('failed');
    const notice = page.querySelector('#looks-unloaded');
    expect(notice?.textContent).toContain(LOOKS_UNLOADED_TEXT.title);
    expect(notice?.nextElementSibling?.id).toBe('hud-status');
    expect(landed).not.toHaveBeenCalled();

    // Try again brings them: the notice goes, the arena and the icon draw again.
    const retry = [...page.querySelectorAll('button')].find((b) => b.textContent === 'Try again');
    retry?.click();
    await vi.waitFor(() => {
      expect(landed).toHaveBeenCalledOnce();
    });
    expect(page.querySelector('#looks-unloaded')).toBeNull();
    expect(page.dataset['looks']).toBeUndefined();
    expect(icon).toHaveBeenLastCalledWith(DESIGN);
    expect(icon).toHaveBeenCalledTimes(2);

    // Here now: nothing waits, nothing is asked again, a draw is made once.
    expect(looks.ready()).toBeUndefined();
    expect(load).toHaveBeenCalledTimes(2);
    drawWithDesigns(() => {
      icon(designOf('brawler'));
    });
    expect(icon).toHaveBeenCalledTimes(3);
  });
});
