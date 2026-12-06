import { BESIDE_LAYOUT } from '../app/layout-query.ts';
import { seriesOver } from '../app/progress-moments.ts';
import {
  awaitingPick,
  bestOfOf,
  formatOf,
  nextMatch,
  remainingOf,
  firstToShowOf,
  scoreOf,
  type NextMatch,
} from '../sim/series.ts';
import { matchWorld } from '../sim/series-verify.ts';
import type { DefinitionLookup, WorldState } from '../sim/types.ts';
import { cue } from '../sound/sound.ts';
import { createWaiting } from './waiting.ts';
import { busyOnClick } from './busy-button.ts';
import { createEndButtons } from './series/end-buttons.ts';
import { element, setAttr, setHidden, setText, newButton } from './dom.ts';
import { createPairing } from './balls/pairing.ts';
import { createLeaveConfirm } from './series/leave-confirm.ts';
import { createSeriesToss } from './series/coin-toss.ts';
import { createPickBanner } from './series/pick-banner.ts';
import { createPickRows } from './series/pick-rows.ts';
import { createSeriesBar } from './series/series-bar.ts';
import { createRoundHead } from './series/round-head.ts';
import { createSeriesTrack } from './series/series-track.ts';
import { createMatchStory } from './match-story.ts';
import { createFirstSeriesParts } from './series/first-series-parts.ts';
import { createShareLink } from './series/share-link.ts';
import {
  lastPlayOf,
  offersLeave,
  seriesScreenOf,
  trackOf,
  type SeriesMoment,
  type SeriesPhase,
} from './series/series-view.ts';
import { BOT_SEATS, otherSide } from './series/seats.ts';
import {
  betweenLine,
  finalLine,
  linkPickLine,
  playingLine,
  pickLine,
  FAVOURED_LOSS_LINE,
  UPSET,
} from './series-text.ts';
import { createSeriesResult } from './series/series-result.ts';
import { roundUpset } from './series/upsets.ts';

export interface SeriesActions {
  /** Plays the next match: the next round, or a drawn round again. */
  readonly onNext: () => void;
  /** The player picked `ball` for the coming round (a Reveal or Showdown turn). */
  /** Online, a request: the ball tapped shows it is working, the rest wait (busy-button.ts). */
  readonly onPick: (ball: string) => unknown;
  /** Offline: same lineups, new seed. Online: ask the friend, or say yes (a request, ADR 0055). */
  readonly onRematch: () => unknown;
  /** Online: No thanks to the friend's rematch (a request). */
  readonly onDecline?: () => unknown;
  /** Online, at a finished series' result: its rounds again from round 1 (ADR 0088). */
  readonly onWatchAgain?: () => void;
  /** Back to the lineup builder: Change balls against the bot, Home online. */
  readonly onNewSeries: () => void;
  /** Against the bot, at the end: Home (ADR 0081). */
  readonly onHome?: () => void;
  /** Leaves the series before it is decided (it is held, to resume). */
  readonly onLeave: () => unknown;
  /** Something on the panel moved on by itself (the coin toss's stages): draw it again. */
  readonly onRedraw?: () => void;
}

export type { SeriesPhase } from './series/series-view.ts';

/** Where the series panel draws: the panel itself, and its way out, last under the match. */
export interface SeriesPanelRoots {
  readonly panel: HTMLElement;
  /**
   * Holds "Leave series". It sits after the health bars and speed, so while a round plays the way
   * out is at the bottom of the panel rather than between the score and the fight.
   */
  readonly exit: HTMLElement;
}

export interface SeriesPanel {
  setVisible(visible: boolean): void;
  /** Cheap to call every frame: only changed parts are touched. Returns the phase shown. */
  update(moment: SeriesMoment): SeriesPhase;
  /** Focuses what the player does next: a pick, Play round, or New series. */
  focusAction(): void;
}

/**
 * The best-of-3 screens, visual first (ADR 0025). While a round is fought: the track under the
 * arena. Between rounds (the arena makes way): the track, then either "Your pick" with one row
 * per option, or the next pairing large with Play round. At the end: who won, the score, every
 * round on the track, Rematch and New series. The sentences of series-text.ts are kept for screen
 * readers, in a live region.
 */
export function createSeriesPanel(
  roots: SeriesPanelRoots,
  definitions: DefinitionLookup,
  actions: SeriesActions,
  /**
   * An online series (ADR 0052): it goes on without this page, so leaving asks nothing, the way
   * on at the end is Home, and no replay link is offered (the series is on the server).
   */
  online = false,
): SeriesPanel {
  const { panel: root, exit } = roots;
  root.replaceChildren();
  root.className = 'series';
  const nameOf = (id: string) => definitions.get(id)?.name ?? id;

  // The fight's screen has no header row (ADR 0087): this is its one level-one heading.
  const heading = element('h1', 'visually-hidden', 'Best of 3');
  heading.id = 'series-heading';
  root.setAttribute('aria-labelledby', heading.id);
  // Announced when it changes: the round starting, a result, a pick due, the series result.
  const status = element('p', 'visually-hidden');
  status.setAttribute('aria-live', 'polite');

  // The full track. While a round plays on a phone it waits under the score line (ADR 0039):
  // opened, it stays open for the rest of that round and closes when the next one starts. A phone
  // turned sideways reads the line between rounds too (ADR 0067), so the picks show without a
  // scroll; the track opened there closes when the fight starts.
  const track = createSeriesTrack(definitions);
  track.element.id = 'series-track';
  /** The round the score line names (0-based): the one fought, or between rounds the next. */
  let fought: number | undefined;
  /** Which line the track was opened under: the phase and its round. */
  let lineKey: string | undefined;
  let trackOpenFor: string | undefined;
  let drawBar = (): void => undefined;
  const toggleTrack = () => {
    trackOpenFor = trackOpenFor === undefined ? lineKey : undefined;
    root.toggleAttribute('data-track-open', trackOpenFor !== undefined);
    drawBar();
  };

  // What is being played, and the legend's ? for every symbol the series shows (ADR 0035).
  const bar = createSeriesBar({ id: track.element.id, onToggle: toggleTrack });
  // Between rounds it is a round screen, with the header row of every round screen (round-head.ts),
  // which holds the ? and the gear then; no Back: Leave series is at the foot, and the browser's Back
  // holds the series. A fight and the series' end keep the bar's one row with them.
  const head = createRoundHead(undefined, bar);

  // The result as a sticker (ADR 0055): who won, and the score from the player's side.
  const result = createSeriesResult();

  // Reveal's coin toss before round 1's pick (ADR 0061): offline it flips as the pick opens here
  // (a rematch), once per series; live at the server's time on both phones.
  const toss = createSeriesToss(() => actions.onRedraw?.());
  const banner = createPickBanner(definitions);
  const picks = createPickRows(definitions, actions.onPick);
  // The first series' round 2 line and its result's new ways to play (ADR 0090).
  const firstSeries = createFirstSeriesParts();

  // How the round just played was won (ADR 0036, 0037), between rounds and at the end: last, and
  // quiet while a pick is asked for, so it never competes with the choice.
  const story = createMatchStory(definitions);
  const favouredLine = element('p', 'series-favoured-loss', FAVOURED_LOSS_LINE);
  favouredLine.hidden = true;

  // The next round as the ready card shows it (ADR 0038); the live status says it in words.
  const pairing = createPairing();
  pairing.element.classList.add('series-pairing');
  pairing.element.setAttribute('aria-hidden', 'true');

  const buttons = element('div', 'hud-actions');
  const next = button('Play round', 'hud-button hud-button-primary', actions.onNext);
  const { rematch, newSeries, home } = createEndButtons(online, actions);
  const decline = button('No thanks', 'hud-button', () => undefined);
  busyOnClick(decline, () => actions.onDecline?.());
  const again = button('Watch again', 'hud-button hud-button-primary', () => {
    actions.onWatchAgain?.();
  });
  // Online: why it waits, or how it ended; by turns, waiting on the other, the waiting card.
  const note = element('p', 'series-note');
  const waiting = element('div', 'series-waiting');
  let waitingKey = '';
  buttons.append(next, again, rematch, decline, newSeries, home);
  const share = createShareLink();
  // Leaving forgets the series (ADR 0042), so it is asked once, in place. Online it doesn't.
  const leave = createLeaveConfirm(actions.onLeave, !online);
  root.append(
    heading,
    head.element,
    ...bar.parts,
    status,
    result.element,
    firstSeries.newWays,
    note,
    waiting,
    toss.element,
    track.element,
    banner.element,
    firstSeries.coach,
    picks.element,
    pairing.element,
    buttons,
    share.element,
    story.element,
    favouredLine,
  );
  exit.replaceChildren(leave.element);

  function button(text: string, className: string, onClick: () => void): HTMLButtonElement {
    const node = newButton(className, text);
    node.addEventListener('click', onClick);
    return node;
  }

  // The same opening world for the same play, so the story isn't reset every frame.
  let told: { readonly key: string; readonly world: WorldState } | undefined;
  function startOf(play: NextMatch): WorldState {
    const key = [play.round, play.attempt, play.seed, play.a, play.b].join(':');
    if (told?.key !== key) told = { key, world: matchWorld(play, definitions) };
    return told.world;
  }

  let phase: SeriesPhase = 'playing';
  /** The phase last drawn, none before the first: a series already over when opened is quiet. */
  let drawnPhase: SeriesPhase | undefined;
  return {
    setVisible(visible) {
      root.hidden = !visible;
      exit.hidden = !visible;
      // Leaving the screen any other way (Back) answers the question with Stay.
      if (!visible) leave.close();
    },
    focusAction() {
      // Beside the court (a phone turned sideways, ADR 0067 addendum of 2026-11-22) the round screen
      // opens at its top, its header and track in view: scrolling to the action would cut them off
      // at the top edge. On a phone the action is scrolled to, as before.
      const options = { preventScroll: matchMedia(BESIDE_LAYOUT).matches };
      if (!picks.element.hidden) picks.focus(options);
      else if (!next.hidden) next.focus(options);
      else if (!newSeries.hidden) newSeries.focus(options);
    },
    update(moment) {
      const { state, current, linkState } = moment;
      const seats = moment.seats ?? BOT_SEATS;
      const them = otherSide(seats.you);
      // What shows and which controls, from the pure model: never a screen with no way on.
      const screen = seriesScreenOf(moment);
      const { choice, pairing: pair, actions } = screen;
      const phaseBefore = drawnPhase;
      phase = screen.phase;
      drawnPhase = phase;
      const playing = phase === 'playing';
      const finished = phase === 'finished';
      setAttr(root, 'data-phase', phase);
      // The track's open state belongs to the round being fought (or picked for), so a new round
      // and its fight each start closed.
      fought = playing ? current?.round : finished ? undefined : state.rounds.length;
      lineKey = fought === undefined ? undefined : `${phase}:${String(fought)}`;
      if (trackOpenFor !== lineKey) trackOpenFor = undefined;
      root.toggleAttribute('data-track-open', trackOpenFor !== undefined);
      const score = scoreOf(state);
      drawBar = () => {
        bar.show(
          state.setup,
          fought === undefined
            ? undefined
            : {
                round: fought,
                you: score[seats.you],
                bot: score[them],
                open: trackOpenFor !== undefined,
              },
          seats,
        );
      };
      drawBar();
      head.show(fought ?? 0, phase === 'between');
      // A result reached on this page (not a series already over when opened): the player's
      // progress is written now (ADR 0102, progress-sync.ts).
      if (finished && phaseBefore !== undefined && phaseBefore !== 'finished') seriesOver();
      // The match just played, a drawn play included (ADR 0038).
      const last = playing ? undefined : lastPlayOf(state);
      const lastRound = last === undefined ? undefined : state.rounds[last.round];
      story.show(
        last === undefined ? undefined : startOf(last),
        last === undefined ? undefined : `Round ${String(last.round + 1)}`,
        // Whose ball is whose, so even a mirror reads plainly.
        last === undefined
          ? undefined
          : (['a', 'b'] as const).map((side) =>
              side === seats.you
                ? `your ${nameOf(last[side])}`
                : `${seats.their} ${nameOf(last[side])}`,
            ),
        lastRound !== undefined && roundUpset(state.setup, lastRound) ? UPSET : undefined,
      );
      setHidden(favouredLine, last === undefined || last.round !== moment.favouredLoss);
      track.update(state, trackOf(state, playing ? current : undefined, seats.you), seats);

      const dueNow = moment.due ?? [awaitingPick(state)];
      const due = playing || linkState !== undefined ? undefined : dueNow.includes(seats.you);
      const upcoming = nextMatch(state);
      const roundsPlayed = state.rounds.length;

      // The result, at the end only.
      result.update(state, seats, finished);
      // Heard as the series ends on this screen; a finished series opened later is quiet.
      if (finished && phaseBefore !== undefined && phaseBefore !== 'finished') {
        cue(state.winner === seats.you ? 'seriesWin' : 'seriesLoss');
      }

      // Your pick: the banner names what is answered, the rows are the options.
      const reveal = formatOf(state.setup) === 'reveal';
      // Reveal's coin toss leads round 1's pick when the series opens here: a rematch, or live
      // (ADR 0041, 0061). Its words stay on the banner once the coin has landed.
      const first =
        reveal && roundsPlayed === 0 && state.pending.length === 0 && !finished
          ? firstToShowOf(state.setup)
          : undefined;
      // Live and not started: nothing of round 1 shows before its toss is known (the waiting card).
      const tossing =
        toss.tossing(moment, first, actions.includes('pick')) || moment.online?.starting === true;
      setHidden(track.element, tossing);
      setHidden(banner.element, !actions.includes('pick') || tossing);
      setHidden(picks.element, !actions.includes('pick') || tossing);
      if (choice !== undefined) {
        picks.show(choice, seats);
        banner.show(choice, first, seats);
      }

      // Between rounds with nothing to decide: the next pairing, and one button to play it.
      setHidden(pairing.element, pair === undefined);
      if (pair !== undefined) {
        const known = (id: string | undefined) =>
          id === undefined ? undefined : definitions.get(id);
        pairing.show(known(pair.you), known(pair.bot));
      }
      const play = actions.includes('play');
      setHidden(next, !play);
      setText(
        next,
        state.pending.length > 0 ? '↻ Replay round' : `Play round ${String(roundsPlayed + 1)}`,
      );
      const asked = actions.includes('rematch');
      const fresh = actions.includes('newSeries');
      const watch = actions.includes('watchAgain');
      setHidden(again, !watch);
      setHidden(rematch, !asked);
      setHidden(decline, !actions.includes('decline'));
      // Online, Home steps back beside a Rematch (ADR 0055): one main button. Waiting on the
      // other player there is none: Home is the way out, as on every waiting screen.
      const waitingOn = !playing && moment.online?.waiting !== undefined;
      if (online) newSeries.classList.toggle('hud-button-primary', !asked && !watch && !waitingOn);
      setHidden(newSeries, !fresh);
      setHidden(home, !actions.includes('home'));
      setHidden(buttons, !play && !asked && !watch && !fresh && !actions.includes('decline'));
      share.show(finished && !online && moment.guided !== true);
      firstSeries.show(
        moment.guided === true,
        choice,
        actions.includes('pick') && !tossing,
        finished,
      );
      leave.setHidden(!offersLeave(screen, moment.online));
      leave.setLive(moment.online?.live === true);
      const said = playing ? undefined : moment.online?.note;
      setHidden(note, said === undefined);
      setText(note, said ?? '');
      const waits = playing ? undefined : moment.online?.waiting;
      const key = waits === undefined ? '' : [waits.title, waits.line, waits.who].join('|');
      if (key !== waitingKey) {
        waitingKey = key;
        waiting.replaceChildren(...(waits === undefined ? [] : [createWaiting(waits)]));
      }
      setHidden(waiting, waits === undefined);

      let text = '';
      if (playing && current !== undefined) {
        text = playingLine(current, nameOf, bestOfOf(state.setup), seats);
      } else if (finished) text = finalLine(state, seats);
      else if (tossing) text = '';
      else if (due === true && choice !== undefined) {
        text = pickLine(choice, roundsPlayed, remainingOf(state, them), nameOf, first, seats);
      } else if (upcoming !== undefined) text = betweenLine(state, upcoming, nameOf, seats);
      else if (linkState !== undefined) text = linkPickLine(roundsPlayed);
      else if (said !== undefined) text = said;
      else if (waits !== undefined) text = `${waits.title} · ${waits.line}`;
      setText(status, text);
      return phase;
    },
  };
}
