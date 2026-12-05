// The balls' designs as a chunk asked for as the page starts (looks.ts), like the manual, the series
// and online play (ADR 0094 and its 2026-12-06 addendum). Every screen draws balls (the arena, home's
// demo, the icons in a picker, the draft, the Balls tab, marks and the matchup chart), so every screen
// waits for them: main.ts gates the first paint and every move on `ready`, and once they are here
// it is undefined and nothing waits. When they come the arena draws again; icons already drawn
// draw themselves again (`drawWithDesigns`), all before anything shows.
//
// A chunk that fails to load (the network dropped as the page started) shows the one failure notice
// in the screen's place, over whatever screen is on show, with Try again, which asks again and, once
// the designs are here, takes the notice away and draws again. Until then no ball is seen at all.
import { designsHere, useDesigns, type BallDesigns } from '../render/looks.ts';
import { element } from '../ui/dom.ts';
import { createNotice } from '../ui/notice.ts';

export const LOOKS_UNLOADED_TEXT = {
  title: 'The game didn’t load',
  body: 'Check your connection, then try again.',
} as const;

/** The balls' designs, and when the page can show them (`gateRoutes`, route-gate.ts). */
export interface LazyLooks {
  /** Undefined once the designs are here; else a promise that settles as they come or fail. */
  ready(): Promise<void> | undefined;
}

/** The chunk: every ball's design. */
const loadChunk = (): Promise<BallDesigns> =>
  import('../render/ball-designs/index.ts').then(({ BALL_DESIGNS }) => BALL_DESIGNS);

/**
 * `stage` is marked while the notice stands in for every screen (looks-unloaded.css); the notice
 * goes in its HUD, before the status, with a tab's header (no Back: the tab bar leads away).
 * `landed` draws the arena again once the designs have come.
 */
export function createLazyLooks(
  stage: HTMLElement,
  landed: () => void,
  load: () => Promise<BallDesigns> = loadChunk,
): LazyLooks {
  let loading: Promise<void> | undefined;
  let notice: HTMLElement | undefined;
  // Marked until the designs are here (no look of its own: nothing shows till then), so a flow that
  // opens the page in a frame can check that nothing showed before them.
  stage.dataset['looks'] = 'coming';

  function showNotice(): void {
    stage.dataset['looks'] = 'failed';
    if (notice !== undefined) return;
    const root = element('section', '');
    root.id = 'looks-unloaded';
    root.setAttribute('aria-label', 'BallBattle');
    const status = stage.querySelector('#hud-status');
    (status?.parentElement ?? stage).insertBefore(root, status);
    notice = root;
    createNotice(root, () => undefined, { tab: 'play' }).show({
      title: LOOKS_UNLOADED_TEXT.title,
      body: [LOOKS_UNLOADED_TEXT.body],
      buttons: [{ text: 'Try again', onClick: () => ask() }],
    });
  }

  function ask(): Promise<void> {
    loading ??= load().then(
      (designs) => {
        useDesigns(designs);
        notice?.remove();
        notice = undefined;
        delete stage.dataset['looks'];
        landed();
      },
      () => {
        // Not loaded: the notice says so, and Try again (or the next move) asks again.
        loading = undefined;
        showNotice();
      },
    );
    return loading;
  }
  void ask();

  return {
    ready: () => (designsHere() ? undefined : ask()),
  };
}
