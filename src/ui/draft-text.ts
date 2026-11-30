// What the draft says (ADR 0095): its screen, its turn line, the first draft's coach, and how the
// Play tab names it. Pure, so the words are tested without a DOM.
import type { TossStage } from '../app/coin-toss.ts';
import type { VersusCount } from '../app/draft-hints.ts';
import type { LineupKind } from '../sim/draft.ts';
import type { Steps } from './notice-content.ts';

/** The draft screen's heading. */
export const DRAFT_TITLE = 'Draft';

/** How each way of picking is named in What to play and the vs Bot setup, with a short hint. */
export const PICKING_CHOICES: Readonly<
  Record<LineupKind, { readonly text: string; readonly hint: string }>
> = {
  draft: { text: 'Draft', hint: 'see theirs' },
  blind: { text: 'Blind', hint: 'unseen' },
};

/** The picking row's name in What to play and the setup. */
export const PICKING_LABEL = 'Picking';

/** The chosen picking's rule, a sentence under its row. */
export const PICKING_RULES: Readonly<Record<LineupKind, string>> = {
  draft: 'Take turns picking. A ball one side takes is gone for the other.',
  blind: 'Both pick a lineup without seeing the other’s.',
};

/**
 * The first draft's coach (ADR 0095), once per device, with the marks' legend: what a ball's mark
 * means, the row a chosen ball shows, and the ring on a threat.
 */
export const FIRST_DRAFT_STEPS: Steps = {
  title: 'How a draft goes',
  items: [
    'Pick in turns. A ball they take is gone for you.',
    '▲ favoured vs the ball beside it, ▼ weak vs it; ▲▲ and ▼▼ by more.',
    'Tap a ball to see it against each of theirs. ! marks a ball of theirs favoured vs yours.',
  ],
  unordered: true,
};

/** Who the player drafts against: the bot ("Normal bot"), or a friend live (ADR 0095 phase 2). */
export interface DraftThem {
  readonly name: string;
  readonly bot: boolean;
}

/** The other side as the turn banner names it: "Bot", or the friend's name. */
export const pickerName = (them: DraftThem): string => (them.bot ? 'Bot' : them.name);

/**
 * Where a pick sits in its side's run of the snake (ADR 0095): one alone, or the first or second
 * of two in a row.
 */
export type PickRun = 'one' | 'first of two' | 'second of two';

/**
 * The turn banner's words (2026-11-30): "Your pick", "Your pick: 1 of 2" and "2 of 2" when the
 * player picks twice in a row, else "Bot picking…" or "Jo picking…". The seconds are shown beside
 * it, never in it, so a screen reader hears the turn change and not every second.
 */
export function turnLine(turn: 'a' | 'b' | undefined, run: PickRun, them: DraftThem): string {
  if (turn === 'a') {
    if (run === 'first of two') return 'Your pick: 1 of 2';
    if (run === 'second of two') return 'Your pick: 2 of 2';
    return 'Your pick';
  }
  if (turn === 'b') return `${pickerName(them)} picking…`;
  return 'Draft done';
}

/** The tab's title while the player's pick waits and the page is in the background. */
export const YOUR_PICK_TITLE = 'Your pick!';

/** The banner's countdown turns the warning colour for the last this many seconds. */
export const URGENT_SECONDS = 5;

/** How long the line saying the clock took a pick for the player shows, before the turn line. */
export const AUTO_PICK_NOTICE_MS = 3_000;

/** The line when the clock took the player's pick (live): what they got. */
export function autoPickLine(ball: string): string {
  return `Time’s up: picked ${ball} for you`;
}

/** The main button: what it takes, or what is needed before it can. */
export function takeLabel(chosen: string | undefined, yourTurn: boolean, them: DraftThem): string {
  if (!yourTurn) return them.bot ? 'Wait for the bot' : `Wait for ${them.name}`;
  return chosen === undefined ? 'Tap a ball' : `Take ${chosen}`;
}

/** The note on a taken ball's tile, against the bot. */
export const TAKEN_NOTES = { a: 'Yours', b: 'Bot’s' } as const;

/** Each tray's name against the bot, as read and as shown. */
export const TRAY_NAMES = { a: 'You', b: 'Bot' } as const;

/** The notes on taken balls' tiles: "Yours", and the bot's or the friend's. */
export const takenNotesOf = (them: DraftThem): Readonly<Record<'a' | 'b', string>> =>
  them.bot ? TAKEN_NOTES : { a: TAKEN_NOTES.a, b: `${them.name}’s` };

/** Each tray's name: "You", and "Bot" or the friend's name. */
export const trayNamesOf = (them: DraftThem): Readonly<Record<'a' | 'b', string>> =>
  them.bot ? TRAY_NAMES : { a: TRAY_NAMES.a, b: them.name };

/** What the pool's hints are read against: the other side's picks. */
export const againstOf = (them: DraftThem): string =>
  them.bot ? 'the bot’s picks' : `${them.name}’s picks`;

/**
 * The line under the trays: the chosen ball against theirs, or what a tap shows. In the game's
 * words (ADR 0024): a counter is "favoured", never "beats".
 */
export function versusLine(
  chosen: string | undefined,
  count: VersusCount | undefined,
  theirsCount: number,
): string {
  if (chosen === undefined || count === undefined) {
    return theirsCount === 0 ? 'Marks show once they pick' : 'Tap a ball to compare it with theirs';
  }
  if (theirsCount === 0) return `${chosen}: nothing of theirs to face yet`;
  const beats = count.beats > 0 ? `favoured vs ${String(count.beats)} of theirs` : undefined;
  const loses = count.losesTo > 0 ? `weak vs ${String(count.losesTo)}` : undefined;
  if (beats !== undefined && loses !== undefined) return `${chosen} ${beats} · ${loses}`;
  if (beats !== undefined) return `${chosen} ${beats}`;
  if (loses !== undefined) return `${chosen} ${loses} of theirs`;
  return `${chosen} is even with all of theirs`;
}

/**
 * A ball of theirs favoured against some of the player's, as read: "Frost, favoured vs your Archer
 * and Titan".
 */
export function threatSpoken(name: string, beaten: readonly string[]): string {
  const list =
    beaten.length <= 1
      ? (beaten[0] ?? '')
      : `${beaten.slice(0, -1).join(', ')} and ${beaten.at(-1) ?? ''}`;
  return `${name}, favoured vs your ${list}`;
}

/**
 * The draft's coin toss under the coin: who picks first, and so who shows first in round 1 (the
 * other side, ADR 0095).
 */
export function draftTossWords(stage: TossStage, youFirst: boolean, them: DraftThem): string {
  if (stage === 'ready') return 'Get ready';
  if (stage === 'flipping') return 'Coin toss…';
  if (youFirst) return 'You pick first';
  const name = them.bot ? 'Bot' : them.name;
  return `${name} picks first, so you show first in round 1`;
}

/** The turn line while the coin is in the air. */
export const TOSS_TURN_LINE = 'Who picks first?';

/** The unlock card's line for the draft (ADR 0090's "New: more ways to play"). */
export const DRAFT_NEW_WAY = 'Draft: take turns picking, and take the balls that beat theirs.';
