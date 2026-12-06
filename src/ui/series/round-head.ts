// The header row of a round screen (ADR 0087 addendum of 2026-12-07): round 1's pick against the
// bot and every later round's pick, against the bot or live, wear the one frame: the lead slot
// (Back to the lineup in round 1 against the bot, empty after it), "Round 2", the legend's ? and the
// gear, last. The series bar under it says the score (series-bar.ts); a fight has no header row,
// its bar holding the ? and the gear (series-bar.css).
import { setHidden } from '../dom.ts';
import { createScreenHeader, type ScreenHeader } from '../screen-header.ts';
import type { SeriesBar } from './series-bar.ts';

export interface RoundHead {
  readonly element: HTMLElement;
  /** Moves focus to the heading. */
  focus(): void;
  /**
   * Names the round (0-based) and shows the row or not (the series panel: between rounds only, the
   * bar's own ? and gear in its place otherwise); cheap to call every frame, it writes only a change.
   */
  show(round: number, shown?: boolean): void;
}

/** Back where the screen has one (round 1 against the bot: to the lineup). */
export interface RoundBack {
  readonly label: string;
  readonly onBack: () => void;
}

/** `bar`: the series bar under the row, whose ? and gear show only while the row doesn't. */
export function createRoundHead(back?: RoundBack, bar?: SeriesBar): RoundHead {
  const header: ScreenHeader = createScreenHeader(
    'Round 1',
    back?.label ?? 'Back',
    back?.onBack ?? (() => undefined),
    { legend: true },
  );
  if (back === undefined) header.setBack(false);
  header.element.classList.add('round-head');
  // With a bar, hidden until shown: the bar's own ? and gear are the ones until then.
  header.element.hidden = bar !== undefined;
  let titled = 'Round 1';
  return {
    element: header.element,
    focus: () => {
      header.focus();
    },
    show(round, shown = true) {
      setHidden(header.element, !shown);
      bar?.setTools(!shown);
      const title = `Round ${String(round + 1)}`;
      if (title === titled) return;
      titled = title;
      header.setTitle(title);
    },
  };
}
