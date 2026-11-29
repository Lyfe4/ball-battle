// What the draft says (ADR 0095): its screen, its turn line, the first draft's coach, and how the
// Play tab names it. Pure, so the words are tested without a DOM.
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

/** The first draft's coach (ADR 0095), once per device. */
export const FIRST_DRAFT_STEPS: Steps = {
  title: 'How a draft goes',
  items: [],
  note: 'Pick in turns. A ball they take is gone for you. Pick balls that beat theirs.',
};

/** The line saying whose pick it is: the player's (which of how many), or the bot's. */
export function turnLine(
  turn: 'a' | 'b' | undefined,
  picked: number,
  size: number,
  bot: string,
  first = false,
): string {
  // The coin toss decided who picks first (ADR 0095); the other side shows first in round 1.
  if (turn === 'a' && first) return 'You won the toss: your pick first';
  if (turn === 'b' && first) return `${bot} won the toss: it picks first…`;
  if (turn === 'a') return `Your pick · ${String(picked + 1)} of ${String(size)}`;
  if (turn === 'b') return `${bot} is picking…`;
  return 'Draft done';
}

/** The main button: what it takes, or what is needed before it can. */
export function takeLabel(chosen: string | undefined, yourTurn: boolean): string {
  if (!yourTurn) return 'Wait for the bot';
  return chosen === undefined ? 'Tap a ball' : `Take ${chosen}`;
}

/** The note on a taken ball's tile. */
export const TAKEN_NOTES = { a: 'Yours', b: 'Bot’s' } as const;

/** Each tray's name, as read and as shown. */
export const TRAY_NAMES = { a: 'You', b: 'Bot' } as const;

/** The unlock card's line for the draft (ADR 0090's "New: more ways to play"). */
export const DRAFT_NEW_WAY = 'Draft: take turns picking, and take the balls that beat theirs.';
