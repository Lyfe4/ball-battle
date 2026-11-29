// A rematch reaches both players wherever they are in the game (ADR 0055, 0070; playtests of
// 2026-11-19 and 2026-11-23). A live match that ends on this device is remembered for as long as a
// rematch of it can move (rematch-watch.ts in app), from the end of its last fight: a match played
// out is finished at its last pick, and "not offered" until that fight ends means not yet. Away
// from the rematch's own screens (the end screen and the new lineup ask for themselves), this asks
// every ASK_MS while something can happen, and says so on the incoming banner (ADR 0086) on any
// calm screen, never over a fight, where it waits:
//
// - the other player asks: who, the seconds left, Accept (straight to the lineup) and No thanks;
// - both said yes, this player's lineup to come: "Player 4821 accepted", the seconds, Choose lineup;
//   home shows the way back too (`back`);
// - the new match started once this player's lineup was in: straight into it;
// - a no, or the time running out, to the one who asked and to anyone who said yes, with OK; never
//   when the end screen already said it (`endingTold`, ADR 0086).
//
// A hidden page doesn't ask, and asks at once when back. Every time is the server's.
//
// On the Realtime poke (ADR 0082, `poke-pace.ts`): with the socket up, the other's ask, answer and
// lineup arrive by poke, so the watch reads on a poke, every SAFETY_MS and just after the next
// deadline (the last fight's end, the answer's or the lineups'); down, every ASK_MS as before.
import { callApi, failureKindOf } from '../app/api.ts';
import { createPokePace, type PokePace } from '../app/poke-pace.ts';
import { pokes } from '../app/pokes.ts';
import type { DeviceStorage } from '../app/online-device.ts';
import { writeOnlineSeriesParams, writeStartParams } from '../app/online-url.ts';
import {
  forgetRematchWatch,
  rememberRematchWatch,
  rematchWatchFor,
  rematchWatchOf,
  WATCH_MS,
  watchAskMs,
  type RematchWatch,
} from '../app/rematch-watch.ts';
import { decodeRematchView, type RematchView } from '../api/rematch.ts';
import type { SeriesView } from '../api/series.ts';
import { seatsOf } from '../app/online-series.ts';
import { createIncomingBanner } from '../ui/online/incoming-banner.ts';
import { rematchIncoming } from './incoming-text.ts';
import { failureLine } from './online-failure-text.ts';
import { challengeLine } from './online-text.ts';
import {
  rematchBackOf,
  rematchNoticeOf,
  rematchNotYet,
  rematchOpen,
  type RematchBack,
} from './rematch-text.ts';

/** How often a page away from the end screen asks while a rematch can still move. */
export const ASK_MS = 2_000;
/** With the poke socket up: a safety read this often, for a poke Realtime lost. */
export const WATCH_SAFETY_MS = 10_000;
/** The seconds on the notice are redrawn this often while it shows. */
const DISPLAY_MS = 250;
/** Kept a little past the server's deadline, for clocks and a slow last read. */
const DEADLINE_MARGIN_MS = 10_000;

export interface RematchWatchHost {
  readonly storage: DeviceStorage;
  go(write: (params: URLSearchParams) => void): void;
  /** Reads the rematch's lineups first, so its Accept stays busy until they show drawn. */
  primeStart?(id: string): Promise<void>;
  /** A fight is on screen: nothing may cover it, so the notice and a move wait. */
  fighting(): boolean;
  /**
   * The rematch's own screen shows for the ended series this names (its end screen, or the new
   * lineup handed in from `?rematch=`): it asks for itself, so the watch keeps quiet.
   */
  ownScreen(): string | undefined;
  /** The live series on screen, if any: the new match once it started. */
  seriesShown(): string | undefined;
  /** Series `id`'s end screen already said why its rematch ended: Home never says it again. */
  endingTold(id: string): boolean;
  /** Home's way back changed: shown while the rematch waits on this player. */
  backChanged(back: RematchHomeBack | undefined): void;
  /**
   * Whom the sender's waiting screen waits for, while it shows (ADR 0089 addendum of 2026-11-28):
   * no rematch banner of the same person sits on it.
   */
  waitingFor?(): string | undefined;
}

/** Home's way back to a rematch (2026-11-23): where it goes and what it says. */
export interface RematchHomeBack {
  readonly kind: RematchBack;
  readonly they: string;
  open(): void;
}

export interface RematchWatcher {
  /** A live series ended on this device: a rematch of it may be asked from now on. */
  ended(view: SeriesView): void;
  /** The screen changed (a fight started or ended, another screen): shown or asked again. */
  refresh(): void;
  /** A rematch of the last live match can still be asked or move (the inbox reads quickly). */
  active(): boolean;
}

export function createRematchWatch(root: HTMLElement, host: RematchWatchHost): RematchWatcher {
  let watch = rematchWatchOf(host.storage, Date.now());
  let rematch: RematchView | undefined;
  /** When `rematch` was answered, by this device's clock: the server's time moves on from it. */
  let heardAt = 0;
  /** This device saw both say yes: an ending without a match is said to this player too. */
  let saidYes = false;
  let failure: string | undefined;
  let asking: number | undefined;
  let ticking: number | undefined;
  /** A request (a read or an answer) is out: nothing else is sent until it is back. */
  let busy = false;
  /** This watch has been asked about once: from then on, every ASK_MS (a failure too). */
  let askedOnce = false;
  /** The reads' pace on the poke while the watch asks; a poke during a read asks once more after. */
  let pace: PokePace | undefined;
  let again = false;
  /** Away from the rematch's own screens at the last schedule: arriving away asks at once. */
  let wasAway = false;

  const serverNow = () => (rematch === undefined ? 0 : rematch.now + Date.now() - heardAt);
  const away = () => watch !== undefined && host.ownScreen() !== watch.id;
  /** The last fight still plays: a rematch can't be asked yet, but will be. */
  const notYet = () =>
    watch !== undefined && rematch !== undefined && rematchNotYet(rematch, watch.opensAt);

  function forget(): void {
    pace?.stop();
    pace = undefined;
    if (watch !== undefined) forgetRematchWatch(host.storage, watch.id);
    watch = undefined;
    rematch = undefined;
    saidYes = false;
    failure = undefined;
    askedOnce = false;
  }

  /** The rematch's lineups picked together (ADR 0080). */
  const toLineup = async () => {
    const id = rematch?.startId;
    if (id == null) return;
    await host.primeStart?.(id);
    host.go((url) => {
      writeStartParams(url, id);
    });
  };

  const notice = createIncomingBanner(root, 'Rematch', {
    accept: async () => {
      const watching = watch;
      // Both said yes already: Choose lineup.
      if (watching !== undefined && rematch?.state === 'agreed') await toLineup();
      else await answer('yes');
    },
    decline: () => answer('no'),
    dismiss: () => {
      forget();
      render();
    },
    // A rematch has no × (it can't wait anywhere else): its answers or its 30 s end it.
    later: () => undefined,
  });

  function stopAsking(): void {
    if (asking !== undefined) window.clearTimeout(asking);
    asking = undefined;
  }

  /** A poke, or the socket going up or down: ask now, or once the request that is out is back. */
  function readNow(): void {
    if (busy) again = true;
    else if (asking !== undefined) {
      stopAsking();
      void ask();
    }
  }

  /**
   * Asks again in ASK_MS (at once the first time) while away, visible, and something can still
   * happen. A timer already set is kept: the display tick redraws four times a second.
   */
  function schedule(): void {
    const waiting = notYet();
    // Just left the end screen (home, the manual): ask at once, not after a safety wait.
    const arriving = away() && !wasAway;
    wasAway = away();
    if (arriving) stopAsking();
    const open = away() && (rematch === undefined || rematchOpen(rematch) || waiting);
    if (!open) {
      pace?.stop();
      pace = undefined;
    }
    if (!open || document.hidden || busy) stopAsking();
    else {
      pace ??= createPokePace(pokes, WATCH_SAFETY_MS, readNow);
      // Before the last fight ends nothing can happen: the next ask is at its end.
      const opens = waiting && watch !== undefined ? watch.opensAt - serverNow() : 0;
      const until = rematch?.deadline == null ? null : rematch.deadline - serverNow();
      const paced = pace;
      const ms =
        !askedOnce || again || arriving
          ? 0
          : watchAskMs(ASK_MS, opens, until, (today, left) => paced.delay(today, left));
      again = false;
      asking ??= window.setTimeout(() => {
        asking = undefined;
        void ask();
      }, ms);
    }
  }

  /**
   * Takes an answer. The watch is kept as long as the rematch can move: past the offer's two
   * minutes, a yes gives the lineups a minute more, and a watch that ran out on its first guess
   * dropped a rematch still waiting for this player after a reload (2026-11-23).
   */
  function take(next: RematchView): void {
    rematch = next;
    heardAt = Date.now();
    failure = undefined;
    if (next.state === 'agreed') saidYes = true;
    const watching = watch;
    // The wait that ends next: the answer's or the lineups' deadline, or, before the last fight's
    // end, the whole offer from that end.
    const ends =
      next.deadline ??
      (watching !== undefined && rematchNotYet(next, watching.opensAt)
        ? watching.opensAt + WATCH_MS
        : null);
    if (watching !== undefined && ends !== null) {
      const until = heardAt + ends - next.now + DEADLINE_MARGIN_MS;
      if (until > watching.until) {
        watch = { ...watching, until };
        rememberRematchWatch(host.storage, watch);
      }
    }
  }

  async function ask(): Promise<void> {
    const watching = watch;
    if (watching === undefined || busy) return;
    busy = true;
    askedOnce = true;
    const answer = await callApi<unknown>('GET', `series/${watching.id}/rematch`);
    busy = false;
    if (watch?.id !== watching.id) return;
    const next = answer.ok ? decodeRematchView(answer.body) : undefined;
    if (next !== undefined) take(next);
    // Gone (a 404 after Forget me on another device): nothing more will come of it.
    else if (!answer.ok && answer.kind === 'error' && answer.status === 404) forget();
    render();
  }

  async function answer(reply: 'yes' | 'no'): Promise<void> {
    const watching = watch;
    if (watching === undefined) return;
    stopAsking();
    busy = true;
    const sent = await callApi<unknown>('POST', `series/${watching.id}/rematch`, { answer: reply });
    busy = false;
    if (watch?.id !== watching.id) return;
    const next = sent.ok ? decodeRematchView(sent.body) : undefined;
    if (next !== undefined) take(next);
    else if (!sent.ok) {
      failure = failureLine(failureKindOf(sent), sent.kind === 'error' ? sent.message : undefined);
    }
    // A no: this player knows; nothing more to show or ask.
    if (reply === 'no' && next !== undefined) forget();
    // Accept takes them straight to the new lineup.
    else if (next?.state === 'agreed' && !next.lineupIn) await toLineup();
    render();
  }

  /** Home's way back while the rematch waits on this player, else none. */
  function homeBack(watching: RematchWatch | undefined): RematchHomeBack | undefined {
    if (watching === undefined || rematch === undefined) return undefined;
    const kind = rematchBackOf(rematch, watching.you, serverNow());
    if (kind === undefined) return undefined;
    const open =
      kind === 'lineup'
        ? () => toLineup()
        : () => {
            host.go((url) => {
              writeOnlineSeriesParams(url, watching.id);
            });
          };
    return { kind, they: watching.they, open };
  }

  /** Shows what there is to say now, moves into a new match that started, and asks again. */
  function render(): void {
    const watching = watch;
    let said =
      watching === undefined || rematch === undefined || !away()
        ? undefined
        : rematchNoticeOf(
            rematch,
            watching.you,
            watching.they,
            serverNow(),
            saidYes,
            watching.bestOf,
          );
    host.backChanged(away() ? homeBack(watching) : undefined);
    if (said?.kind === 'started') {
      const { seriesId } = said;
      // Already on it (its lineup screen moved in), or moved now once no fight is on.
      if (host.seriesShown() === seriesId) forget();
      else if (!host.fighting()) {
        forget();
        host.go((url) => {
          writeOnlineSeriesParams(url, seriesId);
        });
      }
      notice.show(undefined);
      host.backChanged(undefined);
      schedule();
      return;
    }
    // News the end screen already said is not said again away from it (ADR 0086).
    if (said?.kind === 'ended' && watching !== undefined && host.endingTold(watching.id)) {
      said = undefined;
    }
    // Never over a waiting screen for the same person: one invitation per pair (the server's rule)
    // leaves nothing to say there, and a stray one would read as two at once.
    const sameAsWaiting = watching !== undefined && host.waitingFor?.() === watching.they;
    const calm = away() && !host.fighting() && !sameAsWaiting;
    // Nothing more can come of it, and nothing to say: the watch ends.
    if (rematch !== undefined && !rematchOpen(rematch) && !notYet() && said === undefined) forget();
    notice.show(
      calm && said !== undefined && watching !== undefined
        ? rematchIncoming(said, watching.they, challengeLine(watching))
        : undefined,
      failure,
    );
    const counting = calm && (said?.kind === 'asked' || said?.kind === 'agreed');
    if (counting && ticking === undefined) {
      ticking = window.setInterval(render, DISPLAY_MS);
    } else if (!counting && ticking !== undefined) {
      window.clearInterval(ticking);
      ticking = undefined;
    }
    schedule();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      watch ??= rematchWatchOf(host.storage, Date.now());
      void ask();
    } else stopAsking();
  });
  // A watch remembered from before a reload (the tab closed and opened again in time).
  queueMicrotask(render);

  return {
    ended(view) {
      const { live } = view;
      if (live == null || view.status === 'open' || watch?.id === view.id) return;
      watch = rematchWatchFor({ ...view, live }, seatsOf(view).they, Date.now());
      rematch = undefined;
      saidYes = false;
      failure = undefined;
      askedOnce = false;
      rememberRematchWatch(host.storage, watch);
      render();
    },
    refresh() {
      if (watch !== undefined && watch.until <= Date.now()) forget();
      render();
    },
    active: () => watch !== undefined && watch.until > Date.now(),
  };
}
