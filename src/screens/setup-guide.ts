// What setting up a series against the bot teaches (ADR 0090): the guided first series' lineup and
// first pick, and each format's first-time box (Blind on the lineup, Showdown on round 1's pick).
// Split from series-setup.ts, which asks it at each step.
import { firstSeries } from '../app/first-series-device.ts';
import { FIRST_SERIES, starterTrio } from '../app/first-series-setup.ts';
import { formatOf, type BestOf, type Format, type SeriesState } from '../sim/series.ts';
import type { DefinitionLookup } from '../sim/types.ts';
import {
  FIRST_SERIES_GUIDE,
  FIRST_VISIT,
  firstPickSteps,
  formatSteps,
  SERIES_STEPS,
} from '../ui/first-series-text.ts';
import type { CoachTip } from '../ui/coach.ts';
import type { LineupGuide } from '../ui/series/lineup-step.ts';

export interface SetupGuide {
  /**
   * The guided first series (ADR 0090): a first visit's Best of 3 · Reveal, against the Easy bot on
   * a seed where the bot shows first; its lineup teaches and offers Pick for me.
   */
  guided(): boolean;
  /** What the lineup teaches now: the first series', or Blind's first time. */
  lineup(): LineupGuide | undefined;
  /** What round 1's pick teaches: the first answer's ▲, or Showdown's first time. */
  answer(state: SeriesState): CoachTip | undefined;
  /** The bot's ball shown first in the guided series' round 1, which the first pick answers. */
  shownFirst(state: SeriesState): string | undefined;
  /**
   * A series in this format started: its first-time box comes down. True when it was up: the
   * series is that way's first, a tutorial (tutorial-pace.ts).
   */
  taught(format: Format): boolean;
}

export function createSetupGuide(
  ballIds: readonly string[],
  lookup: DefinitionLookup,
  rules: () => { readonly format: Format; readonly bestOf: BestOf },
): SetupGuide {
  /**
   * The formats whose first-time box is up on this page: taken once per device (first-series.ts),
   * it stays up until a series in that format starts, so a Back and forth doesn't lose it.
   */
  const teaching = new Set<Format>();
  function formatBox(shown: Format): CoachTip | undefined {
    if (!teaching.has(shown) && !firstSeries.takeFormatBox(shown)) return undefined;
    teaching.add(shown);
    const steps = formatSteps(shown);
    return steps === undefined ? undefined : { steps };
  }

  const guided = () => {
    const { format, bestOf } = rules();
    return !firstSeries.done() && format === FIRST_SERIES.format && bestOf === FIRST_SERIES.bestOf;
  };

  function shownFirst(state: SeriesState): string | undefined {
    if (!guided() || formatOf(state.setup) !== FIRST_SERIES.format) return undefined;
    return state.picks.find((pick) => pick.round === 0 && pick.side === 'b')?.ball;
  }

  return {
    guided,
    lineup() {
      if (guided()) {
        return {
          tip: { steps: SERIES_STEPS, step: { at: 1, of: FIRST_SERIES_GUIDE } },
          pickForMe: starterTrio(ballIds),
          line: FIRST_VISIT.play,
        };
      }
      const tip = rules().format === 'blind' ? formatBox('blind') : undefined;
      return tip === undefined ? undefined : { tip };
    },
    answer(state) {
      if (formatOf(state.setup) === 'showdown') return formatBox('showdown');
      const shown = shownFirst(state);
      if (shown === undefined) return undefined;
      const steps = firstPickSteps(lookup.get(shown)?.name ?? shown);
      return { steps, step: { at: 2, of: FIRST_SERIES_GUIDE } };
    },
    shownFirst,
    taught: (format) => teaching.delete(format),
  };
}
