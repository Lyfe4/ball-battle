// The bot series' screens (its rules, draft, lineup and round screens, series.ts) as a chunk of
// their own: about a fifth of the page's first script, which home's first paint never needs. Like
// the Balls manual (manual-lazy.ts) and online play (online-lazy.ts, ADR 0094), the chunk is asked
// for as the page starts, so it is nearly always there before any tap, and a page that goes offline
// later still has it. A series screen never shows without its code: main.ts waits on `ready` before
// it shows one, so a cold link's first paint waits for the chunk and a move keeps the screen it
// leaves until the series can show, whole.
//
// Until it lands the stand-in answers as the page would with no series on screen: home's Play reads
// what is held from the device's own save (the same keys the screens read when they come), New
// series forgets it as soon as the screens are here, and nothing is drawn or played. A chunk that
// fails to load is asked for again on the next move to a series screen.
import { loadSeries, loadSetup, type SaveStorage } from '../app/series-save.ts';
import { heldPlayOf, type HeldPlay } from '../app/held-play.ts';
import { isHeldDraft } from '../app/draft-session.ts';
import { writeSeriesModeParams } from '../app/series-url.ts';
import type { ScreenHandler } from '../app/router.ts';
import { getElement } from '../ui/dom.ts';
import type { SeriesPanelRoots } from '../ui/series-panel.ts';
import type { BallDefinition, DefinitionLookup } from '../sim/types.ts';
import type { SeriesController } from './series-play.ts';
import type { SeriesSetupFlow } from './series-setup.ts';
import type { SeriesScreens, SeriesScreensHost } from './series.ts';

/** The series' screens, and when they can show (`gateRoutes`, route-gate.ts). */
export interface LazySeriesScreens extends SeriesScreens {
  /** Undefined once the screens' code is here; else a promise that settles as it comes or fails. */
  ready(): Promise<void> | undefined;
}

/** What the chunk holds: series.ts. */
interface SeriesChunk {
  createSeriesScreens(
    roots: { readonly setup: HTMLElement; readonly play: SeriesPanelRoots },
    balls: readonly BallDefinition[],
    lookup: DefinitionLookup,
    host: SeriesScreensHost,
  ): SeriesScreens;
}

/** What the device holds before the screens come: a saved series, else a draft under way. */
function savedPlay(storage: SaveStorage, lookup: DefinitionLookup): HeldPlay | undefined {
  const series = loadSeries(storage, lookup);
  const undecided =
    series !== undefined && series.state.winner === undefined ? series.state : undefined;
  const { drafting } = loadSetup(storage, lookup);
  return heldPlayOf(
    undecided,
    drafting !== undefined && isHeldDraft(drafting) ? drafting : undefined,
  );
}

/** The page's places for the series: its setup screen and its round panel. */
export function seriesRoots(): { readonly setup: HTMLElement; readonly play: SeriesPanelRoots } {
  return {
    setup: getElement('series-setup', HTMLElement),
    play: {
      panel: getElement('series', HTMLElement),
      exit: getElement('series-exit', HTMLElement),
    },
  };
}

/** The chunk: series.ts. */
const loadChunk = (): Promise<SeriesChunk> => import('./series.ts');

export function createLazySeriesScreens(
  roots: { readonly setup: HTMLElement; readonly play: SeriesPanelRoots },
  balls: readonly BallDefinition[],
  lookup: DefinitionLookup,
  host: SeriesScreensHost,
  load: () => Promise<SeriesChunk> = loadChunk,
): LazySeriesScreens {
  let real: SeriesScreens | undefined;
  let loading: Promise<void> | undefined;
  /** New series was pressed before the screens came: they forget what they adopt. */
  let forgotten = false;
  let setupVisible = false;
  let playVisible = false;

  // Marked until the screens' code is here (no look of its own: the setup is hidden till then), so
  // a flow that opens the page in a frame can wait for it.
  roots.setup.dataset['chunk'] = 'coming';

  function ask(): Promise<void> {
    loading ??= load()
      .then((chunk) => {
        real = chunk.createSeriesScreens(roots, balls, lookup, host);
        if (forgotten) real.forget();
        real.setup.setVisible(setupVisible);
        real.play.setVisible(playVisible);
        delete roots.setup.dataset['chunk'];
      })
      .catch(() => {
        // Not loaded (offline as the page started): the next series screen asks again.
        loading = undefined;
      });
    return loading;
  }
  void ask();

  const held = (): HeldPlay | undefined =>
    real !== undefined ? real.held() : forgotten ? undefined : savedPlay(host.storage, lookup);

  // Before the chunk: a setup nobody can see, and no series on screen.
  const setup: SeriesSetupFlow = {
    setVisible(visible) {
      setupVisible = visible;
      if (real === undefined) roots.setup.hidden = !visible;
      else real.setup.setVisible(visible);
    },
    show: (step, link) => real?.setup.show(step, link),
    keep: (series) => real?.setup.keep(series),
    heldDraft: () => {
      const now = held();
      return now?.kind === 'draft' ? now.session : undefined;
    },
    forgetDraft: () => real?.setup.forgetDraft(),
  };
  const play: SeriesController = {
    isPlaying: () => real?.play.isPlaying() ?? false,
    roundOnArena: () => real?.play.roundOnArena() ?? false,
    hasSeries: () => real?.play.hasSeries() ?? false,
    held: () => {
      const now = held();
      return now?.kind === 'series' ? now.state : undefined;
    },
    resume: () => real?.play.resume(),
    adopt: (saved) => real?.play.adopt(saved),
    address: () => real?.play.address(),
    hold: () => real?.play.hold(),
    forget: () => real?.play.forget(),
    phase: () => real?.play.phase(),
    setVisible(visible) {
      playVisible = visible;
      real?.play.setVisible(visible);
    },
    start: (series, fromLink, firstPick, coached) => {
      real?.play.start(series, fromLink, firstPick, coached);
    },
    paceAt: (tick) => real?.play.paceAt(tick) ?? 1,
    settle: (world) => real?.play.settle(world),
    update: (world, celebrated) => real?.play.update(world, celebrated),
  };
  const screen: ScreenHandler<'series'> = {
    show: (route, from) => real?.screen.show(route, from),
    leave: () => real?.screen.leave?.(),
  };

  return {
    setup,
    play,
    screen,
    held,
    resume() {
      if (real !== undefined) {
        real.resume();
        return;
      }
      // As series.ts's: the held series' own entry again, or the held draft's.
      const now = held();
      host.go((url) => {
        if (now?.kind === 'draft') {
          writeSeriesModeParams(url, now.session.format, 'draft', now.session.bestOf);
          return;
        }
        const series = now?.state.setup;
        writeSeriesModeParams(url, series?.format, 'play', series?.bestOf);
      });
    },
    forget() {
      if (real !== undefined) {
        real.forget();
        return;
      }
      forgotten = true;
    },
    ready: () => (real === undefined ? ask() : undefined),
  };
}
