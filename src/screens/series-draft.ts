// The draft against the bot, wired (ADR 0095): its session, the bot's picks on a readable beat,
// the device's save after every pick (ADR 0042) and, once both sides have their balls, the series
// it plays handed on to round 1's pick. The screen (ui/series/draft-step.ts) only draws. A fresh
// draft opens with its coin toss (who picks first, 2026-11-30): the bot's first pick waits for it.
import { offlineToss, type TossTimes } from '../app/coin-toss.ts';
import {
  beginDraft,
  botPicks,
  pickBall,
  setupOf,
  suggestionOf,
  turnOf,
  type DraftFormat,
  type DraftSession,
} from '../app/draft-session.ts';
import { firstSeries } from '../app/first-series-device.ts';
import { generateSeed } from '../app/fresh-seed.ts';
import type { BestOf, SeriesSetup } from '../sim/series.ts';
import type { BallDefinition } from '../sim/types.ts';
import type { BallInfoLink } from '../ui/balls/ball-link.ts';
import type { CoachTip } from '../ui/coach.ts';
import { FIRST_DRAFT_STEPS } from '../ui/draft-text.ts';
import { setupLine } from '../ui/modes-text.ts';
import { PICKING_CHOICES } from '../ui/draft-text.ts';
import { createDraftStep } from '../ui/series/draft-step.ts';
import { LEVEL_NAMES } from '../ui/series-text.ts';

/**
 * How long the bot "thinks" before its pick lands: long enough to read whose turn it is and see
 * the ball arrive, never instant (ADR 0095). Timing, not motion, so reduced motion keeps it.
 */
export const BOT_PICK_MS = 900;
/** The pause on the finished draft before round 1's pick, so its last ball is seen landing. */
export const DRAFT_DONE_MS = 700;

export interface DraftHost {
  /** The draft changed: kept on the device, so a reload carries on from here. */
  save(session: DraftSession | undefined): void;
  /** Back from the draft (the draft stays saved). */
  back(): void;
  /**
   * Both sides have their balls: the series to play, round 1's pick next. `coached`: drafted under
   * the first draft's coach, so its series is a tutorial (tutorial-pace.ts).
   */
  done(setup: SeriesSetup, coached: boolean): void;
  /** The level chosen here becomes the bot's (ADR 0046). */
  level(level: string): void;
  /** The chosen ball's manual page; Back returns to the draft, kept as it was. */
  readonly ballLink: BallInfoLink;
}

/** True once, the first time this device drafts: the coach (ADR 0095); the draft isn't new after. */
function takeFirstDraft(): boolean {
  if (!firstSeries.takeDraftBox()) return false;
  firstSeries.chose('draft');
  return true;
}

export interface DraftFlow {
  readonly element: HTMLElement;
  /** Opens a draft for these rules: the saved one when it is for them, else a fresh one. */
  open(format: DraftFormat, bestOf: BestOf, level: string, saved: DraftSession | undefined): void;
  /** Leaves the draft on screen without acting (another step shows): the bot stops. */
  pause(): void;
}

export function createDraftFlow(balls: readonly BallDefinition[], host: DraftHost): DraftFlow {
  const roster = balls.map((ball) => ball.id);
  let session: DraftSession | undefined;
  let timer: number | undefined;
  /** The coach stays up through this device's first draft, Back and forth included. */
  let teaching = false;
  /** Each draft's toss, by its seed: it plays once, as the draft first shows with no picks. */
  const tossed = new Map<number, TossTimes>();
  const tossOf = (current: DraftSession): TossTimes | undefined => {
    if (current.draft.a.length + current.draft.b.length > 0) return undefined;
    let times = tossed.get(current.seed);
    if (times === undefined) {
      times = offlineToss(Date.now());
      tossed.set(current.seed, times);
    }
    return times;
  };

  const step = createDraftStep(balls, {
    ballLink: host.ballLink,
    onBack: () => {
      pause();
      host.back();
    },
    onTake: (ball) => {
      if (session === undefined || turnOf(session) !== 'a') return undefined;
      changed(pickBall(session, ball, roster));
      return undefined;
    },
    onLevel: (level) => {
      if (session === undefined || session.draft.a.length > 0) return;
      host.level(level);
      // Nothing of the player's depends on the level yet: the draft starts again under it.
      pause();
      changed(beginDraft(session.seed, level, session.format, session.bestOf), true);
    },
  });

  const viewOf = (current: DraftSession) => {
    const tip: CoachTip | undefined = teaching ? { steps: FIRST_DRAFT_STEPS } : undefined;
    const suggestion = suggestionOf(current, roster);
    const times = tossOf(current);
    return {
      draft: current.draft,
      rulesLine: `${setupLine(current.format, current.bestOf)} · ${PICKING_CHOICES.draft.text}`,
      them: { name: `${LEVEL_NAMES[current.level] ?? current.level} bot`, bot: true },
      level: { id: current.level, open: current.draft.a.length === 0 },
      ...(tip === undefined ? {} : { tip }),
      ...(suggestion === undefined ? {} : { suggestion }),
      ...(times === undefined
        ? {}
        : { toss: { key: String(current.seed), times, now: () => Date.now() } }),
    };
  };

  function pause(): void {
    if (timer !== undefined) window.clearTimeout(timer);
    timer = undefined;
  }

  /** Draws `next`, keeps it, and sets the bot (or the end of the draft) going. */
  function changed(next: DraftSession, fresh = false): void {
    session = next;
    host.save(next);
    if (fresh) step.open(viewOf(next));
    else step.update(viewOf(next));
    carryOn();
  }

  function carryOn(): void {
    pause();
    const current = session;
    if (current === undefined) return;
    if (turnOf(current) === 'b') {
      // Its first pick waits for the coin to land and be read.
      const landed = Math.max(0, (tossOf(current)?.doneAt ?? 0) - Date.now());
      timer = window.setTimeout(() => {
        timer = undefined;
        changed(botPicks(current, roster));
      }, landed + BOT_PICK_MS);
      return;
    }
    const setup = setupOf(current);
    if (setup === undefined) return;
    timer = window.setTimeout(() => {
      timer = undefined;
      const coached = teaching;
      teaching = false;
      session = undefined;
      host.save(undefined);
      host.done(setup, coached);
    }, DRAFT_DONE_MS);
  }

  return {
    element: step.element,
    open(format, bestOf, level, saved) {
      pause();
      if (!teaching) teaching = takeFirstDraft();
      const resumes =
        saved?.format === format && saved.bestOf === bestOf && setupOf(saved) === undefined;
      session = resumes ? saved : beginDraft(generateSeed(), level, format, bestOf);
      host.save(session);
      step.open(viewOf(session));
      carryOn();
    },
    pause,
  };
}
