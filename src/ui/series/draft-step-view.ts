// What the draft screen (ADR 0095, draft-step.ts) is told to show, DOM-free so the pure code that
// builds it (the bot's draft, the live draft's `start-draft-view.ts`) is tested without a page.
import type { TossTimes } from '../../app/coin-toss.ts';
import type { DraftState } from '../../sim/draft.ts';
import type { CoachTip } from '../coach-tip.ts';
import type { DraftThem } from '../draft-text.ts';

/** What the draft shows now. */
export interface DraftStepView {
  /** Both sides' picks from the player's seat: `a` is the player's, `b` the other side's. */
  readonly draft: DraftState;
  /** "Best of 5 · Reveal · Draft": what the draft is for. */
  readonly rulesLine: string;
  /** Who the player drafts against. */
  readonly them: DraftThem;
  /** Against the bot: its level, and whether it can still change (nothing depends on it yet). */
  readonly level?: { readonly id: string; readonly open: boolean };
  /** The first draft's coach, or nothing. */
  readonly tip?: CoachTip;
  /** Pick for me's ball, on the player's turn. */
  readonly suggestion?: string;
  /** Live: the seconds left on the pick due. */
  readonly seconds?: number;
  /** Live: the seconds a whole pick has (the banner's bar runs down from it). */
  readonly pickSeconds?: number;
  /**
   * Live: the player's latest pick the clock took for them (its pick number and ball), so the screen
   * says so once, briefly, when it lands.
   */
  readonly autoPick?: { readonly index: number; readonly ball: string };
  /**
   * The coin toss for who picks first, before the first pick: its moments on the clock `now` reads
   * (this device's against the bot, the server's live), and a key naming it so it plays once.
   */
  readonly toss?: { readonly key: string; readonly times: TossTimes; readonly now: () => number };
}
