// The draft (ADR 0095): both sides pick their balls in turns from one pool, in view of each other.
// Phone first: under the header what the series is (and the bot's level), then both trays (yours
// and theirs), whose pick it is, the shared ball grid and the one main action. A tap on a ball
// chooses it (the chosen look, ADR 0054) and the main action takes it, so a stray tap costs
// nothing; a taken ball is greyed with whose it is. Each ball in the pool wears a hint of how it
// does against their picks so far, in the matchup marks every screen uses (marks.ts, ADR 0073), so
// a newcomer learns to take the balls that beat theirs. Pick for me chooses a good one. The same
// screen drafts against the bot (screens/series-draft.ts) and against a friend live (phase 2,
// screens/start-draft-view.ts: the seconds left on each pick, Take a request, and Leave match). It
// draws what its controller says; it decides nothing itself. Before the first pick the coin toss
// that decides who picks first plays over the pool (2026-11-30), the series' own coin: nothing can
// be taken until it lands, and nothing moves when it goes. Whose pick it is can't be missed
// (2026-11-30): the sticky turn banner (draft-turn.ts), the pool lit on the player's pick and
// dimmed on theirs, a sound and a buzz as the pick becomes theirs, the tab's title in the
// background (turn-alert.ts).
import { reducedMotion } from '../../app/motion.ts';
import type { TurnAlert } from '../../app/turn-alert.ts';
import { cue } from '../../sound/sound.ts';
import type { BallDefinition } from '../../sim/types.ts';
import { createBallGrid } from '../balls/ball-grid.ts';
import { busyOnClick } from '../busy-button.ts';
import { createCoach } from '../coach.ts';
import { element, setAttr, setHidden, setText, newButton } from '../dom.ts';
import {
  AUTO_PICK_NOTICE_MS,
  autoPickLine,
  DRAFT_TITLE,
  draftTossWords,
  takeLabel,
  takenNotesOf,
  TOSS_TURN_LINE,
  trayNamesOf,
  turnLine,
  type PickRun,
} from '../draft-text.ts';
import { createScreenHeader } from '../screen-header.ts';
import { LEVEL_NAMES } from '../series-text.ts';
import type { DraftState } from '../../sim/draft.ts';
import { createCoinToss } from './coin-toss.ts';
import { draftHintsOf } from './draft-hint-view.ts';
import type { DraftStepView } from './draft-step-view.ts';
import { createDraftTrays } from './draft-trays.ts';
import { createDraftTurn, pageTurnAlert } from './draft-turn.ts';
import { createLeaveConfirm } from './leave-confirm.ts';
import type { BallInfoLink } from '../balls/ball-link.ts';
import { createBallLine } from './ball-line.ts';
import { createLevelChoice } from './level-choice.ts';
import { BOT_SEATS, playerSeats } from './seats.ts';
import { createVersusStrip } from './versus-strip.ts';

export type { DraftStepView } from './draft-step-view.ts';

export interface DraftStep {
  readonly element: HTMLElement;
  /** Shows a draft afresh, focus on the heading. */
  open(view: DraftStepView): void;
  /** Draws a change (a pick made by either side, a second gone), keeping focus where it is. */
  update(view: DraftStepView): void;
}

export interface DraftActions {
  readonly onBack: () => void;
  /** The player takes `ball` on their turn; a promise when it is a request (live). */
  readonly onTake: (ball: string) => Promise<unknown> | undefined;
  /** The player chose the bot's level before their first pick. */
  readonly onLevel?: (level: string) => void;
  /** Live: Leave match, asked first (it forfeits). */
  readonly onLeave?: () => Promise<unknown>;
  /** Against the bot: the chosen ball's line under the trays, linking to its manual page. */
  readonly ballLink?: BallInfoLink;
}

/** Who picks at step `made` of `draft`: the snake from who drafts first (ADR 0095). */
function sideAt(draft: DraftState, made: number): 'a' | 'b' | undefined {
  if (made < 0 || made >= 2 * draft.size) return undefined;
  return made % 4 === 0 || made % 4 === 3 ? draft.first : draft.first === 'a' ? 'b' : 'a';
}

/** Who picks next in `draft`. */
const turnOf = (draft: DraftState): 'a' | 'b' | undefined =>
  sideAt(draft, draft.a.length + draft.b.length);

/** Where the pick due sits in its side's run: alone, or the first or second of two in a row. */
function runOf(draft: DraftState): PickRun {
  const made = draft.a.length + draft.b.length;
  const side = sideAt(draft, made);
  if (side !== undefined && sideAt(draft, made + 1) === side) return 'first of two';
  if (side !== undefined && sideAt(draft, made - 1) === side) return 'second of two';
  return 'one';
}

export function createDraftStep(
  balls: readonly BallDefinition[],
  actions: DraftActions,
): DraftStep {
  const byId = new Map(balls.map((ball) => [ball.id, ball]));
  const nameOf = (id: string) => byId.get(id)?.name ?? id;
  const root = element('section', 'series-step draft-step');
  const header = createScreenHeader(DRAFT_TITLE, 'Back', actions.onBack);

  const mode = element('div', 'lineup-mode');
  const modeName = element('p', 'lineup-mode-name');
  const level = createLevelChoice((id) => actions.onLevel?.(id));
  const levelText = element('p', 'lineup-mode-name draft-level');
  mode.append(modeName, level.element, levelText);
  const teach = createCoach('draft-guide');
  const trays = createDraftTrays(byId);
  const ballLine = actions.ballLink === undefined ? undefined : createBallLine(actions.ballLink);
  /** The ball the line tells of: the last one tapped, kept through a visit to its page. */
  let told: string | undefined;

  const turn = createDraftTurn(() => {
    if (view?.suggestion === undefined) return;
    chosen = view.suggestion;
    draw();
    take.focus();
  });
  /** The sound, the buzz and the tab's title as a pick becomes the player's. */
  const alert: TurnAlert = pageTurnAlert(
    () => {
      cue('yourTurn');
    },
    () => reducedMotion().matches,
  );

  /** The ball chosen in the grid, not yet taken. */
  let chosen: string | undefined;
  /** The latest auto pick already told (or there when the draft opened), and the one on show. */
  let toldAuto = -1;
  let autoShown: { readonly ball: string; readonly timer: number } | undefined;
  let view: DraftStepView | undefined;
  /** While the coin toss plays: nothing is taken until it lands. */
  let tossing = false;
  const yourTurn = () => view !== undefined && !tossing && turnOf(view.draft) === 'a';

  const grid = createBallGrid(balls, {
    label: 'Balls',
    onPick: (id) => {
      if (view === undefined || turnOf(view.draft) === undefined) return;
      chosen = chosen === id ? undefined : id;
      if (chosen !== undefined) told = chosen;
      draw();
      if (chosen !== undefined && yourTurn()) take.focus();
    },
  });

  const take = newButton('hud-button hud-button-primary');
  busyOnClick(take, () => {
    if (chosen === undefined || !yourTurn()) return undefined;
    const ball = chosen;
    chosen = undefined;
    return actions.onTake(ball);
  });
  // Live only: leaving loses the match, so it is asked first, in the danger look, apart.
  const leave =
    actions.onLeave === undefined
      ? undefined
      : createLeaveConfirm(actions.onLeave, true, 'Leave the draft and forfeit?');
  leave?.setLive(true);
  // The chosen ball against their picks, just above the main action (versus-strip.ts).
  const versus = createVersusStrip();
  const footer = element('div', 'screen-footer draft-footer');
  footer.append(versus.element, take);
  // The pool, with the coin toss over it while it plays (it covers, never pushes, the balls).
  const pool = element('div', 'draft-pool');
  const toss = createCoinToss(() => {
    draw();
  });
  pool.append(grid.element, toss.element);
  root.append(header.element, mode, teach.element, trays.element);
  if (ballLine !== undefined) root.append(ballLine.element);
  // The page-colour strip over the stuck banner, so Safari's bars stay dark (draft-turn.css).
  const topStrip = element('div', 'draft-top-strip');
  topStrip.setAttribute('aria-hidden', 'true');
  root.append(topStrip, turn.element, pool);
  if (leave !== undefined) root.append(leave.element);
  root.append(footer);

  /** Plays the toss in `next` (before the first pick); true while it is not over. */
  function tossNow(next: DraftStepView): boolean {
    const play = next.toss;
    const { draft, them } = next;
    const stage = toss.show(
      play === undefined
        ? undefined
        : {
            first: draft.first,
            key: play.key,
            seats: them.bot ? BOT_SEATS : playerSeats('a', them.name),
            times: play.times,
            now: play.now,
            words: (at) => draftTossWords(at, draft.first === 'a', them),
          },
    );
    return stage !== undefined && stage !== 'done';
  }

  function draw(): void {
    if (view === undefined) return;
    const { draft, them } = view;
    tossing = tossNow(view);
    const side = turnOf(draft);
    // A taken ball is out of the pool: greyed, with whose it is.
    const notes = takenNotesOf(them);
    const taken = new Map<string, string>([
      ...draft.a.map((id) => [id, notes.a] as const),
      ...draft.b.map((id) => [id, notes.b] as const),
    ]);
    if (chosen !== undefined && taken.has(chosen)) chosen = undefined;
    const hints = draftHintsOf(byId, draft, taken, chosen, them);
    trays.update({ a: draft.a, b: draft.b }, draft.size, side, trayNamesOf(them), hints.trays);
    const theirs = draft.b.map((id) => byId.get(id));
    versus.show(
      chosen === undefined ? undefined : byId.get(chosen),
      theirs,
      draft.size,
      hints.trays,
    );
    // After a reload nothing was just chosen: the line tells the player's last pick.
    ballLine?.show(byId.get(told ?? draft.a.at(-1) ?? ''));
    // The first draft's coach fills a phone held upright and keeps its room once settled: there
    // the line waits while the coach is up, so nothing moves (draft-step.css). Beside and on a
    // desktop there is room for both: the line shows from the start.
    ballLine?.element.toggleAttribute('data-waits', view.tip !== undefined);
    // The clock took the player's pick: said once, briefly, in the turn line (a status, so read out).
    const line = tossing
      ? TOSS_TURN_LINE
      : autoShown === undefined
        ? turnLine(side, runOf(draft), them)
        : autoPickLine(nameOf(autoShown.ball));
    const whose = tossing ? 'toss' : (side ?? 'done');
    turn.show({
      turn: whose,
      line,
      ...(view.seconds === undefined || view.pickSeconds === undefined
        ? {}
        : { clock: { seconds: view.seconds, total: view.pickSeconds } }),
      pickForMe: yourTurn() && view.suggestion !== undefined,
    });
    // The pool lit on the player's pick, dimmed while the other side picks.
    setAttr(pool, 'data-turn', whose);
    alert.turn(yourTurn());
    grid.update({
      pressed: chosen === undefined ? [] : [chosen],
      unavailable: taken,
      marks: hints.grid,
    });
    const ready = chosen !== undefined && yourTurn();
    // Not `disabled`, so the keyboard keeps it in the tab order (as the lineup's button).
    setAttr(take, 'aria-disabled', ready ? 'false' : 'true');
    const label = takeLabel(chosen === undefined ? undefined : nameOf(chosen), yourTurn(), them);
    setText(take, tossing ? 'Wait for the toss' : label);
    teach.settle(draft.a.length > 0);
  }

  /** Starts the auto pick's line when `next` brings one not yet told. */
  function tellAuto(next: DraftStepView): void {
    const auto = next.autoPick;
    if (auto === undefined || auto.index <= toldAuto) return;
    toldAuto = auto.index;
    if (autoShown !== undefined) window.clearTimeout(autoShown.timer);
    const timer = window.setTimeout(() => {
      autoShown = undefined;
      draw();
    }, AUTO_PICK_NOTICE_MS);
    autoShown = { ball: auto.ball, timer };
  }

  function show(next: DraftStepView): void {
    tellAuto(next);
    view = next;
    setText(modeName, next.rulesLine);
    const bot = next.level;
    setHidden(level.element, bot?.open !== true);
    setHidden(levelText, bot === undefined || bot.open);
    if (bot !== undefined) {
      level.show(bot.id);
      setText(levelText, `vs ${LEVEL_NAMES[bot.id] ?? bot.id} bot`);
    }
    teach.show(next.tip);
    draw();
  }

  return {
    element: root,
    open(next) {
      chosen = undefined;
      // A draft opened afresh (a reload, back from home) tells no auto pick made before it.
      toldAuto = next.autoPick?.index ?? -1;
      if (autoShown !== undefined) window.clearTimeout(autoShown.timer);
      autoShown = undefined;
      leave?.close();
      show(next);
      header.focus();
    },
    update: show,
  };
}
