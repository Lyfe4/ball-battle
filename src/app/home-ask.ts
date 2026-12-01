// When home asks again whether "Back to your match" still has a match to go back to (ADR 0053,
// 0099). Only while it shows on home, with the page seen:
//
// - pokes down (or a build without them): every HOME_ASK_MS, as always;
// - pokes up: the match ending, the lineups made or the lobby answered is a `match` poke, which
//   reads at once, so the wait is only a safety read; a lobby that stops by the clock (nobody pokes)
//   is read just after it would, either way;
// - hidden, nothing: one read when the page shows again; leaving home, or nothing to go back to,
//   stops it and lets the poke socket go.
import type { PokeHub } from './poke-hub.ts';
import { createPokePace, type PokePace } from './poke-pace.ts';

/** How often without pokes. */
export const HOME_ASK_MS = 10_000;
/** How often with them: a safety read for a lost poke. */
export const HOME_SAFETY_MS = 120_000;
/** Read this long after a lobby would stop, past the server's own moment. */
export const HOME_STOP_MARGIN_MS = 500;

export interface HomeAnswer {
  /** "Back to your match" shows: there is something to go back to. */
  readonly back: boolean;
  /** A lobby shown stops this soon unless its sender is heard from (ms). */
  readonly stopsInMs?: number;
}

export interface HomeAskHost {
  /** Asks `/me/match` and redraws Play's place. */
  readonly read: () => Promise<HomeAnswer>;
  /** Home shows. */
  readonly shown: () => boolean;
  /** The page is hidden (`document.hidden`). */
  readonly hidden: () => boolean;
  readonly hub: PokeHub | undefined;
  /** Timers (`setTimeout`); tests give their own. */
  readonly setTimer?: (run: () => void, ms: number) => ReturnType<typeof setTimeout>;
  readonly clearTimer?: (id: ReturnType<typeof setTimeout>) => void;
}

/** What home's read says, for the pace: something to go back to, and a lobby's stop. */
export const homeAnswer = (back: boolean, stopsInMs: number | undefined): HomeAnswer =>
  !back ? { back } : stopsInMs === undefined ? { back } : { back, stopsInMs };

export interface HomeAsk {
  /** Home shows (a visit, Back): read now. */
  ask(): void;
  /** The page was hidden or shown. */
  visibility(): void;
}

export function createHomeAsk(host: HomeAskHost): HomeAsk {
  const setTimer = host.setTimer ?? ((run, ms) => setTimeout(run, ms));
  const clearTimer =
    host.clearTimer ??
    ((id) => {
      clearTimeout(id);
    });
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pace: PokePace | undefined;
  let busy = false;
  let again = false;

  const clear = (): void => {
    if (timer !== undefined) clearTimer(timer);
    timer = undefined;
  };
  const release = (): void => {
    pace?.stop();
    pace = undefined;
  };

  async function ask(): Promise<void> {
    clear();
    if (!host.shown()) {
      release();
      return;
    }
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    let answer: HomeAnswer;
    try {
      answer = await host.read();
    } catch {
      // A failed read keeps what shows; the next one may work.
      answer = { back: pace !== undefined };
    }
    busy = false;
    if (again) {
      again = false;
      void ask();
      return;
    }
    if (!answer.back || !host.shown()) {
      release();
      return;
    }
    pace ??= createPokePace(host.hub, HOME_SAFETY_MS, () => {
      void ask();
    });
    if (host.hidden()) return;
    const stops = answer.stopsInMs;
    const today =
      stops === undefined ? HOME_ASK_MS : Math.min(HOME_ASK_MS, stops + HOME_STOP_MARGIN_MS);
    timer = setTimer(
      () => {
        timer = undefined;
        void ask();
      },
      pace.delay(today, stops),
    );
  }

  return {
    ask() {
      void ask();
    },
    visibility() {
      if (host.hidden()) clear();
      else if (host.shown() && pace !== undefined) void ask();
    },
  };
}
