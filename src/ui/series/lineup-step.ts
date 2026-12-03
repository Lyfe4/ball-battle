import { botChooses } from '../../app/modes.ts';
import { drawBallIcon } from '../../render/ball-icon.ts';
import { BEST_OF, type BestOf, type Format, type Lineup } from '../../sim/series.ts';
import type { BallDefinition } from '../../sim/types.ts';
import { createBallGrid } from '../balls/ball-grid.ts';
import { busyOnClick } from '../busy-button.ts';
import { element, setAttr, setHidden, setText } from '../dom.ts';
import {
  completeLineup,
  draftCount,
  draftOf,
  emptySlotText,
  removeFromDraft,
  toggleInDraft,
  type Draft,
} from '../lineup-draft.ts';
import { setupLine } from '../modes-text.ts';
import { createScreenHeader } from '../screen-header.ts';
import { createCoach, type CoachTip } from '../coach.ts';
import type { BallInfoLink } from '../balls/ball-link.ts';
import { createBallLine } from './ball-line.ts';
import { createLevelChoice } from './level-choice.ts';

/**
 * What a lineup teaches, for a newcomer (ADR 0090): the first series' "How a series goes" and Pick
 * for me, or a format's first time ("How it goes" in Blind).
 */
export interface LineupGuide {
  /** The coach between the rules and the tray, pointing at the slots; settles once they're full. */
  readonly tip?: CoachTip;
  /** In the level's place, Pick for me: fills the tray with these (still changed by a tap). */
  readonly pickForMe?: Lineup;
  /** In place of the rules line: "Your first series · vs Easy bot". */
  readonly line?: string;
}

export interface LineupStep {
  readonly element: HTMLElement;
  /**
   * Shows the lineup step for `format` at `bestOf` balls, with `draft` in the tray and the bot's
   * `level` (where it makes choices), and focuses the heading. Against a player (ADR 0052) there
   * is no level (`undefined`), and `done` names what the full tray does ("Send challenge").
   * `pace` ends the line of what the lineup is for ("by turns", ADR 0085).
   */
  open(
    format: Format,
    draft: Draft,
    level: string | undefined,
    bestOf: BestOf,
    done?: string,
    pace?: string,
  ): void;
  /** The lineup in the tray, complete or not. */
  draft(): Draft;
  /** What this lineup teaches, after `open`; undefined teaches nothing (every later lineup). */
  guide(guide: LineupGuide | undefined): void;
  /**
   * The line under what the lineup is for, against a player picking theirs at the same time ("Jo
   * is choosing · 42 s", ADR 0080); undefined hides it. Written only when it changes.
   */
  status(text: string | undefined): void;
}

export interface LineupActions {
  readonly onBack: () => void;
  /** The tray is full (three balls, or five in a Best of 5) and the player goes on. */
  /** Online, a request: the button shows it is working until it settles (busy-button.ts). */
  readonly onDone: (lineup: Lineup) => unknown;
  /** The tray changed, so the setup keeps it if the player leaves for the manual and comes back. */
  readonly onChange: (draft: Draft) => void;
  /** The player chose the bot's level here (ADR 0046), without leaving the step. */
  readonly onLevel: (level: string) => void;
  /**
   * Change, beside the rules this lineup is for, where they were set without a rules step (Play
   * by turns from a friend's sheet): the rules step, then back here.
   */
  readonly onRules?: () => void;
  /** Against the bot: the chosen ball's line under the tray, linking to its manual page. */
  readonly ballLink?: BallInfoLink;
}

const TRAY_ICON_PX = 36;

/** The first series' quick start (ADR 0090): a ready-made lineup, changed like any other. */
export const PICK_FOR_ME = 'Pick for me';

/**
 * Picking the balls for a series, phone first and showing little (ADR 0025): a tray of three slots
 * (five in a Best of 5, ADR 0048) on top (numbered where the order is set now, not in Reveal), the shared ball grid, and one
 * button to go on. A tap on a ball fills the next empty slot (the
 * order of taps is the order they play). A tap on a filled slot, or on that ball's tile in the grid
 * (marked "Slot N ✕"), takes it out and leaves the slot empty for the next pick, so a swap keeps
 * the order. The rules of a draft are in lineup-draft.ts. Under the header, what the lineup is for
 * ("Best of 3 · Reveal") and the bot's level, changed in place (ADR 0046): home's one tap skips
 * the rules step, so this is where both are seen.
 */
export function createLineupStep(
  balls: readonly BallDefinition[],
  actions: LineupActions,
): LineupStep {
  const byId = new Map(balls.map((ball) => [ball.id, ball]));
  const root = element('section', 'series-step lineup-step');
  const header = createScreenHeader('Your lineup', 'Back', actions.onBack);
  let draft: Draft = [];
  let format: Format = 'blind';
  let size: BestOf = 3;
  let doneText: string | undefined;

  const mode = element('div', 'lineup-mode');
  const modeName = element('p', 'lineup-mode-name');
  const level = createLevelChoice(actions.onLevel);
  const statusLine = element('p', 'lineup-status');
  statusLine.setAttribute('role', 'status');
  statusLine.hidden = true;
  const pickForMe = element(
    'button',
    'hud-button hud-button-compact lineup-pick-for-me',
    PICK_FOR_ME,
  );
  pickForMe.type = 'button';
  pickForMe.hidden = true;
  let starters: Lineup | undefined;
  pickForMe.addEventListener('click', () => {
    if (starters === undefined) return;
    update(draftOf(starters, (id) => byId.has(id), size));
    done.focus();
  });
  mode.append(modeName, level.element, pickForMe, statusLine);
  const teach = createCoach('lineup-guide');
  if (actions.onRules !== undefined) {
    const onRules = actions.onRules;
    const change = element('button', 'hud-button hud-button-compact lineup-rules', 'Change');
    change.type = 'button';
    change.setAttribute('aria-label', 'Change the rules');
    change.addEventListener('click', () => {
      onRules();
    });
    modeName.after(change);
  }

  const tray = element('ol', 'lineup-tray');
  tray.setAttribute('aria-label', 'Your lineup');
  // Enough slots for the longest series; a shorter one hides the rest.
  const slots = Array.from({ length: Math.max(...BEST_OF) }, (_, index) => {
    const item = element('li', 'lineup-tray-item');
    const button = element('button', 'lineup-tray-slot');
    button.type = 'button';
    const number = element('span', 'lineup-tray-number', String(index + 1));
    number.setAttribute('aria-hidden', 'true');
    const icon = element('canvas', 'lineup-tray-icon');
    icon.setAttribute('aria-hidden', 'true');
    const name = element('span', 'lineup-tray-name');
    button.append(number, icon, name);
    button.addEventListener('click', () => {
      if (draft[index] === undefined) return;
      update(removeFromDraft(draft, index));
      // The slot may now be empty: keep focus on it so the keyboard user stays in the tray.
      button.focus();
    });
    item.append(button);
    tray.append(item);
    return { item, button, icon, name };
  });

  const line = actions.ballLink === undefined ? undefined : createBallLine(actions.ballLink);
  /** The ball the line tells of: the last one put in the tray, while it is there. */
  let told: string | undefined;
  const grid = createBallGrid(balls, {
    label: 'Balls',
    onPick: (id) => {
      if (!draft.includes(id)) told = id;
      // In the tray already: the tap takes it out (as a tap on its slot does).
      const adding = !draft.includes(id);
      update(toggleInDraft(draft, id, size));
      if (adding && completeLineup(draft, size) !== undefined) done.focus();
    },
  });

  const done = element('button', 'hud-button hud-button-primary');
  done.type = 'button';
  busyOnClick(done, () => {
    const lineup = completeLineup(draft, size);
    return lineup === undefined ? undefined : actions.onDone(lineup);
  });
  const footer = element('div', 'screen-footer');
  footer.append(done);
  /** The same button, by a name `open`'s `done` (its words) doesn't hide. */
  const doneButton = done;
  root.append(header.element, mode, teach.element, tray);
  if (line !== undefined) root.append(line.element);
  root.append(grid.element, footer);
  /** The rules line as `open` wrote it, for a guide that is taken away. */
  let rulesLine = '';
  let levelShown = false;

  /** Reveal and Showdown pick each round's ball as they go, so the lineup has no order. */
  const unordered = () => format !== 'blind';

  function update(next: Draft): void {
    draft = next;
    actions.onChange(draft);
    slots.forEach((slot, index) => {
      slot.item.hidden = index >= size;
      const ball = byId.get(draft[index] ?? '');
      setText(slot.name, ball?.name ?? emptySlotText(index, !unordered(), size > 3));
      slot.button.classList.toggle('lineup-tray-empty', ball === undefined);
      slot.icon.hidden = ball === undefined;
      if (ball !== undefined) drawBallIcon(slot.icon, ball, TRAY_ICON_PX);
      slot.button.setAttribute(
        'aria-label',
        ball === undefined
          ? `Slot ${String(index + 1)}: empty`
          : `Slot ${String(index + 1)}: ${ball.name}. Take out`,
      );
    });
    const inTray = draft.flatMap((id, index) =>
      id === undefined ? [] : [[id, index + 1] as const],
    );
    grid.update({
      pressed: inTray.map(([id]) => id),
      notes: new Map(
        inTray.map(([id, slot]) => [
          id,
          // Reveal and Showdown set no order here (no slot numbers), so the note is the ✕ alone.
          unordered()
            ? { shown: '✕', spoken: 'in your lineup, tap to take out' }
            : {
                shown: `Slot ${String(slot)} ✕`,
                spoken: `in slot ${String(slot)}, tap to take out`,
              },
        ]),
      ),
    });
    if (told !== undefined && !draft.includes(told)) told = undefined;
    // After a reload nothing was just chosen: the line tells the tray's last ball.
    line?.show(byId.get(told ?? draft.at(-1) ?? ''));
    const complete = completeLineup(draft, size) !== undefined;
    // Acted on: with the slots full, the coach keeps only its title line.
    teach.settle(complete);
    // Not `disabled`: a disabled button leaves the tab order, so Tab from the grid ran off the page
    // before the lineup was full. `aria-disabled` keeps it reachable, saying how many are left;
    // the click does nothing until the lineup is complete (busyOnClick's handler).
    setAttr(done, 'aria-disabled', complete ? 'false' : 'true');
    setText(
      done,
      complete
        ? (doneText ?? (unordered() ? 'Reveal lineups' : 'Start series'))
        : `Pick ${String(size - draftCount(draft))} more`,
    );
  }

  return {
    element: root,
    open(nextFormat, nextDraft, nextLevel, bestOf, done, pace) {
      format = nextFormat;
      size = bestOf;
      doneText = done;
      // Lock in (lineups picked together, ADR 0080) taps (sound.ts); a lineup against the
      // bot goes on quietly.
      if (done === undefined) delete doneButton.dataset['sound'];
      else doneButton.dataset['sound'] = 'tap';
      rulesLine = [setupLine(format, size), ...(pace === undefined ? [] : [pace])].join(' · ');
      setText(modeName, rulesLine);
      // Five slots share the row in a Best of 5 (series-setup.css).
      tray.style.setProperty('--tray-slots', String(size));
      tray.classList.toggle('lineup-tray-compact', size > 3);
      // Blind has no choices a level changes (ADR 0035), so no level to show.
      levelShown = nextLevel !== undefined && botChooses(format);
      level.element.hidden = !levelShown;
      if (nextLevel !== undefined) level.show(nextLevel);
      // In Reveal the order isn't set here (the sides take turns showing), so no numbers.
      tray.classList.toggle('lineup-tray-unordered', unordered());
      update(draftOf(nextDraft, (id) => byId.has(id), size));
      setHidden(statusLine, true);
      header.focus();
    },
    draft: () => draft,
    guide(guide) {
      starters = guide?.pickForMe;
      setHidden(pickForMe, starters === undefined);
      // Pick for me takes the level's place: the first series' bot is set (ADR 0090).
      level.element.hidden = !levelShown || starters !== undefined;
      setText(modeName, guide?.line ?? rulesLine);
      teach.show(guide?.tip);
      teach.settle(completeLineup(draft, size) !== undefined);
    },
    status(text) {
      setHidden(statusLine, text === undefined);
      if (text !== undefined) setText(statusLine, text);
    },
  };
}
