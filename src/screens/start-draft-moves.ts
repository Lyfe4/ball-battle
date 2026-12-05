// The live draft's screen and moves (ADR 0095 phase 2), for the start's controller
// (start-lineup.ts), which reads the start and owns its pace: this draws a drafted start on the
// draft step (opened once, then only when a pick or the seconds change) and sends the player's
// moves. A pick is a request; one refused because the draft moved on (the clock took it) reads
// again; any other failure is the one failure card, with Try again, the draft back after it. Leave
// match forfeits the start and goes home.
import { callApi, type ApiFailure } from '../app/api.ts';
import { secondsUntil } from '../app/live-play.ts';
import { decodeStartView, type StartView } from '../api/start.ts';
import type { BallDefinition } from '../sim/types.ts';
import { firstSeries } from '../app/first-series-device.ts';
import { FIRST_DRAFT_STEPS } from '../ui/draft-text.ts';
import { createDraftStep } from '../ui/series/draft-step.ts';
import { draftStepViewOf, nextPickOf } from './start-draft-view.ts';

export interface DraftMovesHost {
  /** The start on screen with its latest view, when they agree. */
  current(): StartView | undefined;
  /** The server's clock now, as this page keeps it. */
  serverNow(): number;
  /** An answer of the server's taken as the latest view. */
  take(next: StartView): void;
  /** Draws the start again. */
  render(): void;
  /** Reads the start now. */
  readNow(): void;
  /** Stops reading: the screen is going. */
  stop(): void;
  showDraft(): void;
  back(): void;
  home(): void;
  failed(answer: ApiFailure, retry: () => Promise<unknown>): Promise<void>;
}

export interface DraftMoves {
  readonly element: HTMLElement;
  /** Draws `view` (a drafted start); `focus` draws it even when nothing changed. */
  render(view: StartView, focus: boolean): void;
  /** The screen shows a start afresh: the next render opens the draft. */
  reset(): void;
}

export function createDraftMoves(
  balls: readonly BallDefinition[],
  host: DraftMovesHost,
): DraftMoves {
  const roster = balls.map((ball) => ball.id);
  /** The start whose draft is open, and what it last drew. */
  let opened: string | undefined;
  let drawn = '';
  /**
   * The start this device's first draft is (ADR 0095 addendum of 2026-12-06): its coach shows
   * from the coin toss, read before the first pick's clock runs, and stays through that draft.
   */
  let teaching: string | undefined;

  /** The player's draft pick. */
  async function pick(ball: string): Promise<void> {
    const current = host.current();
    const index = current === undefined ? undefined : nextPickOf(current);
    if (current === undefined || index === undefined) return;
    const answer = await callApi<unknown>('POST', `starts/${current.id}`, { pick: ball, index });
    if (!answer.ok) {
      if (answer.kind === 'error' && (answer.status === 400 || answer.status === 409)) {
        host.readNow();
      } else void host.failed(answer, () => pick(ball));
      return;
    }
    const next = decodeStartView(answer.body);
    if (next === undefined) {
      // An answer the page can't read is never dropped in silence: the read decides (and fails
      // with Try again if it can't be read either).
      host.readNow();
      return;
    }
    if (host.current()?.id === current.id) {
      host.take(next);
      // After Try again the failure card is in the draft's place: the draft comes back.
      host.showDraft();
      host.render();
    }
  }

  /** Leave match: the start is lost by forfeit; home once the server says so. */
  async function leave(): Promise<void> {
    const current = host.current();
    if (current === undefined) return;
    const answer = await callApi<unknown>('POST', `starts/${current.id}`, { leave: true });
    if (!answer.ok) {
      void host.failed(answer, () => leave());
      return;
    }
    host.stop();
    host.home();
  }

  const step = createDraftStep(balls, {
    // Back holds the draft: the clock runs on, and home leads back to it (as the lineups, ADR 0080).
    onBack: () => {
      host.back();
    },
    onTake: (ball) => pick(ball),
    onLeave: () => leave(),
  });

  return {
    element: step.element,
    render(view, focus) {
      const pickBy = view.drafted?.pickBy ?? null;
      const seconds = pickBy === null ? undefined : secondsUntil(pickBy, host.serverNow());
      const drafted = draftStepViewOf(view, seconds, roster, () => host.serverNow());
      if (drafted === undefined) return;
      if (opened !== view.id && teaching === undefined && firstSeries.takeDraftBox(true)) {
        teaching = view.id;
      }
      const shown =
        teaching === view.id ? { ...drafted, tip: { steps: FIRST_DRAFT_STEPS } } : drafted;
      const key = `${view.id}:${String(view.drafted?.picks.length)}:${String(seconds)}`;
      if (opened !== view.id) {
        opened = view.id;
        drawn = key;
        host.showDraft();
        step.open(shown);
      } else if (key !== drawn || focus) {
        drawn = key;
        step.update(shown);
      }
    },
    reset() {
      opened = undefined;
      drawn = '';
    },
  };
}
