// The draft (ADR 0095): both sides pick their balls in turns from one pool, in view of each other.
// Phone first: under the header what the series is and the bot's level, then both trays (yours and
// the bot's), whose pick it is, the shared ball grid and the one main action. A tap on a ball
// chooses it (the chosen look, ADR 0054) and the main action takes it, so a stray tap costs
// nothing; a taken ball is greyed with whose it is. Each ball in the pool wears a hint of how it
// does against the bot's picks so far, in the matchup marks every screen uses (marks.ts, ADR
// 0073), so a newcomer learns to take the balls that beat theirs. Pick for me chooses a good one.
// It draws what its controller (screens/series-draft.ts) says; it decides nothing itself.
import { hintOf, type DraftSession } from '../../app/draft-session.ts';
import type { Level } from '../../sim/counter-map.ts';
import type { BallDefinition } from '../../sim/types.ts';
import { createBallGrid } from '../balls/ball-grid.ts';
import { matchupTip, type Lean } from '../balls/matchups.ts';
import { busyOnClick } from '../busy-button.ts';
import { createCoach, type CoachTip } from '../coach.ts';
import { element, setAttr, setHidden, setText } from '../dom.ts';
import { DRAFT_TITLE, TAKEN_NOTES, takeLabel, turnLine } from '../draft-text.ts';
import { createScreenHeader } from '../screen-header.ts';
import { LEVEL_NAMES } from '../series-text.ts';
import { waitingBall } from '../waiting.ts';
import { createDraftTrays } from './draft-trays.ts';
import { createLevelChoice } from './level-choice.ts';
import { PICK_FOR_ME } from './lineup-step.ts';

/** What the draft shows now. */
export interface DraftStepView {
  readonly session: DraftSession;
  /** "Best of 5 · Reveal · Draft": what the draft is for. */
  readonly rulesLine: string;
  /** The level can still change: nothing the player picked depends on it yet. */
  readonly levelOpen: boolean;
  /** The first draft's coach, or nothing. */
  readonly tip?: CoachTip;
  /** Pick for me's ball, on the player's turn. */
  readonly suggestion?: string;
}

export interface DraftStep {
  readonly element: HTMLElement;
  /** Shows a draft afresh, focus on the heading. */
  open(view: DraftStepView): void;
  /** Draws a change (a pick made by either side), keeping focus where it is. */
  update(view: DraftStepView): void;
}

export interface DraftActions {
  readonly onBack: () => void;
  /** The player takes `ball` on their turn. */
  readonly onTake: (ball: string) => void;
  /** The player chose the bot's level before their first pick. */
  readonly onLevel: (level: string) => void;
}

const LEANS: Readonly<Record<number, Lean>> = { 2: 'favoured', 1: 'favoured' };
const leanOf = (standing: number): Lean =>
  LEANS[standing] ?? (standing < 0 ? 'unfavoured' : 'even');
const levelOf = (standing: number): Level | undefined =>
  standing === 2 || standing === -2 ? 'strong' : standing === 0 ? undefined : 'edge';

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
  const level = createLevelChoice(actions.onLevel);
  const levelText = element('p', 'lineup-mode-name draft-level');
  mode.append(modeName, level.element, levelText);
  const teach = createCoach('draft-guide');
  const trays = createDraftTrays(byId);

  const turn = element('div', 'draft-turn');
  /** The waiting ball, in the page only while the bot picks (other screens look for a wait's ball). */
  let thinking: HTMLElement | undefined;
  const turnText = element('p', 'draft-turn-text');
  turnText.setAttribute('role', 'status');
  const pickForMe = element(
    'button',
    'hud-button hud-button-compact draft-pick-for-me',
    PICK_FOR_ME,
  );
  pickForMe.type = 'button';
  turn.append(turnText, pickForMe);

  /** The ball chosen in the grid, not yet taken. */
  let chosen: string | undefined;
  let view: DraftStepView | undefined;

  const grid = createBallGrid(balls, {
    label: 'Balls',
    onPick: (id) => {
      if (
        view === undefined ||
        view.session.draft.a.length + view.session.draft.b.length >= 2 * view.session.size
      )
        return;
      chosen = chosen === id ? undefined : id;
      draw();
      if (chosen !== undefined && yourTurn()) take.focus();
    },
  });
  pickForMe.addEventListener('click', () => {
    if (view?.suggestion === undefined) return;
    chosen = view.suggestion;
    draw();
    take.focus();
  });

  const take = element('button', 'hud-button hud-button-primary');
  take.type = 'button';
  busyOnClick(take, () => {
    if (chosen === undefined || !yourTurn()) return undefined;
    const ball = chosen;
    chosen = undefined;
    actions.onTake(ball);
    return undefined;
  });
  const footer = element('div', 'screen-footer');
  footer.append(take);
  root.append(header.element, mode, teach.element, trays.element, turn, grid.element, footer);

  const turnOf = () => {
    if (view === undefined) return undefined;
    const { draft, size } = view.session;
    const made = draft.a.length + draft.b.length;
    if (made >= 2 * size) return undefined;
    return made % 4 === 0 || made % 4 === 3 ? draft.first : draft.first === 'a' ? 'b' : 'a';
  };
  const yourTurn = () => turnOf() === 'a';

  function draw(): void {
    if (view === undefined) return;
    const { session } = view;
    const { draft } = session;
    const side = turnOf();
    const botName = `${LEVEL_NAMES[session.level] ?? session.level} bot`;
    trays.update({ a: draft.a, b: draft.b }, session.size, side);
    const opening = draft.a.length + draft.b.length === 0;
    setText(turnText, turnLine(side, draft.a.length, session.size, botName, opening));
    setAttr(turn, 'data-turn', side ?? 'done');
    if (side === 'b' && thinking === undefined) {
      thinking = waitingBall('small');
      turn.prepend(thinking);
    } else if (side !== 'b' && thinking !== undefined) {
      thinking.remove();
      thinking = undefined;
    }
    setHidden(pickForMe, side !== 'a' || view.suggestion === undefined);
    // A taken ball is out of the pool: greyed, with whose it is.
    const taken = new Map<string, string>([
      ...draft.a.map((id) => [id, TAKEN_NOTES.a] as const),
      ...draft.b.map((id) => [id, TAKEN_NOTES.b] as const),
    ]);
    if (chosen !== undefined && taken.has(chosen)) chosen = undefined;
    const hints = balls
      .filter((ball) => !taken.has(ball.id))
      .map((ball) => [ball.id, hintOf(ball.id, draft.b)] as const);
    grid.update({
      pressed: chosen === undefined ? [] : [chosen],
      unavailable: taken,
      marks: {
        against: 'the bot’s picks',
        againstOf: new Map(
          hints.flatMap(([id, hint]) =>
            hint.against === undefined ? [] : [[id, nameOf(hint.against)] as const],
          ),
        ),
        leans: new Map(hints.map(([id, hint]) => [id, leanOf(hint.standing)])),
        levels: new Map(hints.map(([id, hint]) => [id, levelOf(hint.standing)])),
        tips: new Map(
          hints.flatMap(([id, hint]) =>
            hint.against === undefined
              ? []
              : [[id, matchupTip(id, hint.against, nameOf, 'yours')] as const],
          ),
        ),
      },
    });
    const ready = chosen !== undefined && yourTurn();
    // Not `disabled`, so the keyboard keeps it in the tab order (as the lineup's button).
    setAttr(take, 'aria-disabled', ready ? 'false' : 'true');
    setText(take, takeLabel(chosen === undefined ? undefined : nameOf(chosen), yourTurn()));
    teach.settle(draft.a.length > 0);
  }

  function show(next: DraftStepView): void {
    view = next;
    setText(modeName, next.rulesLine);
    setHidden(level.element, !next.levelOpen);
    setHidden(levelText, next.levelOpen);
    level.show(next.session.level);
    setText(levelText, `vs ${LEVEL_NAMES[next.session.level] ?? next.session.level} bot`);
    teach.show(next.tip);
    draw();
  }

  return {
    element: root,
    open(next) {
      chosen = undefined;
      show(next);
      header.focus();
    },
    update: show,
  };
}
