// Best of 3's two halves wired to the page: setting a series up (series-setup.ts) and playing it
// (series-play.ts), with their moves between screens. main.ts hands over what they need. A
// series saved before a reload is taken back here, held until the route shows it (ADR 0042).
import '../series.css';
import { clearSeries, loadSeries, saveSeries, type SaveStorage } from '../app/series-save.ts';
import type { ScreenHandler } from '../app/router.ts';
import { firstSeries } from '../app/first-series-device.ts';
import { FIRST_SERIES } from '../app/first-series-setup.ts';
import { writeHomeParams } from '../app/route.ts';
import { seriesRound } from '../app/screen-rules.ts';
import { writeSeriesModeParams } from '../app/series-url.ts';
import type { Navigation } from '../app/navigation.ts';
import type { Tips } from '../app/tips.ts';
import { heldPlayOf, type HeldPlay } from '../app/held-play.ts';
import { createSeriesController, type SeriesController } from './series-play.ts';
import { createSeriesSetup, type SeriesSetupFlow } from './series-setup.ts';
import { createBallLink } from './ball-link.ts';
import type { SeriesPanelRoots } from '../ui/series-panel.ts';
import { seriesDecided } from '../app/progress-moments.ts';
import { marksApply } from '../ui/series/upsets.ts';
import { bestOfOf, formatOf, type SeriesSetup } from '../sim/series.ts';

/** The setup step a series came from: its draft (ADR 0095), else its lineup. */
const stepBefore = (setup: SeriesSetup) => (setup.lineup === 'draft' ? 'draft' : 'lineup');
import type { BallDefinition, DefinitionLookup, WorldState } from '../sim/types.ts';

export interface SeriesScreensHost {
  readonly navigation: Navigation;
  /** Moves to the screen `write` describes, by the Back rules (ADR 0025), and shows it. */
  go(write: (params: URLSearchParams) => void): void;
  /** Shows another screen in place of this entry (a Back fallback). */
  replaceWith(write: (params: URLSearchParams) => void): void;
  showWorld(world: WorldState, seed: number): void;
  /** Puts a finished match on screen as it ended (a round's result, after a reload). */
  showFinished(world: WorldState, seed: number): void;
  /** Where the series is kept across a reload (ADR 0042). */
  readonly storage: SaveStorage;
  /** What this device has been shown: the favoured-loss line is once ever (tips.ts). */
  readonly tips: Pick<Tips, 'takeFavouredLoss'>;
  /** Counts every world put on the arena (the series checks its match is still there). */
  worldsShown(): number;
  /** A series started (the screen is now the series being played). */
  started(): void;
  layoutChanged(): void;
  /** Draws the arena's frame again (which updates the scoreboard). */
  redraw(): void;
  /** Home in place of this entry: the setup's Back, arriving from a link. */
  exitToHome(): void;
}

export interface SeriesScreens {
  readonly setup: SeriesSetupFlow;
  readonly play: SeriesController;
  /** The router's handler for a series URL: a setup step, or a round. */
  readonly screen: ScreenHandler<'series'>;
  /** What home's Play carries on with: the held series, else a draft under way (feedback 1, 3A). */
  held(): HeldPlay | undefined;
  /** Carries on with it: the series' own entry again, or the draft's (the setup's and home's Resume). */
  resume(): void;
  /** Forgets both: home's New series. */
  forget(): void;
}

export function createSeriesScreens(
  roots: { readonly setup: HTMLElement; readonly play: SeriesPanelRoots },
  balls: readonly BallDefinition[],
  lookup: DefinitionLookup,
  host: SeriesScreensHost,
): SeriesScreens {
  const { navigation } = host;
  // A setup moves between its steps without the router: the screen's layout follows the new URL
  // (its shell: the rules and the lineup are tasks, Reveal's round-1 answer a fight, ADR 0087).
  const setup = createSeriesSetup(roots.setup, balls, {
    move: (write) => {
      navigation.go(write);
      host.layoutChanged();
    },
    replace: (write) => {
      navigation.replace(write);
      host.layoutChanged();
    },
    back: (toParent) => {
      navigation.back(toParent);
    },
    exit: () => {
      host.exitToHome();
    },
    held: () => play.held(),
    ballLink: createBallLink((write) => {
      host.go(write);
    }),
    resume: () => {
      resume();
    },
    start: (series, firstPick, coached) => {
      // From the round-1 answer this replaces it: the series is one entry, so Back can't reopen
      // the answer (ADR 0025).
      navigation.go((url) => {
        writeSeriesModeParams(url, series.format, 'play', series.bestOf);
      });
      play.start(series, false, firstPick, coached);
      // After the start, so the arena is on screen to take focus.
      host.started();
    },
  });

  const play = createSeriesController(roots.play, lookup, {
    showWorld: (world, seed) => {
      host.showWorld(world, seed);
    },
    showFinished: (world, seed) => {
      host.showFinished(world, seed);
    },
    save: (session) => {
      if (session === undefined) clearSeries(host.storage);
      else saveSeries(host.storage, session);
    },
    worldsShown: () => host.worldsShown(),
    replaceUrl: (write) => {
      navigation.replace(write);
    },
    layoutChanged: () => {
      host.layoutChanged();
    },
    redraw: () => {
      host.redraw();
    },
    newSeries: (last) => {
      setup.keep(last);
      // Back to the lineup (or a new draft, ADR 0095) this series came from, when it did (ADR 0025).
      host.go((url) => {
        writeSeriesModeParams(url, last.format, stepBefore(last), last.bestOf);
      });
    },
    home: () => {
      host.go(writeHomeParams);
    },
    // The first series is the first visit's (ADR 0090): Best of 3 · Reveal against the Easy bot.
    isFirstSeries: (series) =>
      !firstSeries.done() &&
      series.opponent.kind === 'bot' &&
      series.opponent.bot === FIRST_SERIES.level &&
      formatOf(series) === FIRST_SERIES.format &&
      bestOfOf(series) === FIRST_SERIES.bestOf,
    firstSeriesOver: () => {
      firstSeries.finish();
    },
    // "Your picks" against the bot (ADR 0102), by today's marks, once per series.
    decided: (state) => {
      if (state.setup.opponent.kind === 'bot' && marksApply(state.setup)) seriesDecided(state);
    },
    takeFavouredLoss: (where) => host.tips.takeFavouredLoss(where),
    leave: (left) => {
      navigation.back(() => {
        host.replaceWith((url) => {
          writeSeriesModeParams(
            url,
            left?.format,
            left === undefined ? 'lineup' : stepBefore(left),
            left?.bestOf,
          );
        });
      });
    },
  });

  // A reload: the series as it was, held as a Back would have left it, so the route carries on with
  // it (a round's URL) or offers it back (Resume on the rules and the lineup).
  const saved = loadSeries(host.storage, lookup);
  if (saved !== undefined) play.adopt(saved);

  const screen: ScreenHandler<'series'> = {
    show: (route) => {
      if (route.step !== 'play') {
        // Back (or Leave) keeps an undecided series to resume, with every choice made.
        play.hold();
        host.layoutChanged();
        setup.show(route.step, route.link);
        return;
      }
      const round = seriesRound(route.link, { has: play.hasSeries(), address: play.address() });
      if (round === 'carry on') {
        play.resume();
      } else if (round === 'lineup') {
        host.replaceWith((url) => {
          writeSeriesModeParams(url, route.link.format, 'lineup', route.link.bestOf);
        });
      } else {
        play.start(round.replay, true);
      }
    },
    leave: () => {
      play.hold();
    },
  };

  const held = () => heldPlayOf(play.held(), setup.heldDraft());

  /** The held series' own entry again, or the held draft's; the route carries on with it. */
  function resume(): void {
    const now = held();
    host.go((url) => {
      if (now?.kind === 'draft') {
        writeSeriesModeParams(url, now.session.format, 'draft', now.session.bestOf);
        return;
      }
      const series = now?.state.setup;
      writeSeriesModeParams(url, series?.format, 'play', series?.bestOf);
    });
  }

  function forget(): void {
    play.forget();
    setup.forgetDraft();
  }

  return { setup, play, screen, held, resume, forget };
}
