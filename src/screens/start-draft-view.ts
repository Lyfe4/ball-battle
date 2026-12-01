// The live draft on the page (ADR 0095 phase 2), pure: a drafted start as the draft screen draws it
// from the player's seat. The server holds every pick in the order made; with who drafted first
// and the snake they say whose each is. The player's balls are side A of the screen's draft, the
// friend's side B, so the screen reads the same against a friend as against the bot.
import type { TossTimes } from '../app/coin-toss.ts';
import { suggestionIn } from '../app/draft-session.ts';
import { DRAFT_LEAD_MS, DRAFT_PICK_MS, type StartView } from '../api/start.ts';
import { TOSS_FLIP_MS, TOSS_HOLD_MS } from '../api/live.ts';
import { draftOrder, type DraftState } from '../sim/draft.ts';
import { PICKING_CHOICES } from '../ui/draft-text.ts';
import { setupLine } from '../ui/modes-text.ts';
import type { DraftStepView } from '../ui/series/draft-step-view.ts';

/** The friend as the draft names them. */
export const draftFriendOf = (view: Pick<StartView, 'they'>): string => view.they ?? 'Your friend';

/** The draft from the player's seat: their picks as side A, in the order made. */
export function seatedDraft(view: StartView): DraftState | undefined {
  const drafted = view.drafted;
  if (drafted === null) return undefined;
  const order = draftOrder(drafted.first, drafted.size);
  const mine: string[] = [];
  const theirs: string[] = [];
  drafted.picks.forEach((ball, index) => {
    (order[index] === view.you ? mine : theirs).push(ball);
  });
  return {
    first: drafted.first === view.you ? 'a' : 'b',
    size: drafted.size,
    a: mine,
    b: theirs,
  };
}

/** The player's next pick number (the server's `index`), or undefined when it isn't theirs. */
export function nextPickOf(view: StartView): number | undefined {
  const drafted = view.drafted;
  if (drafted === null || view.seriesId !== null) return undefined;
  const order = draftOrder(drafted.first, drafted.size);
  const index = drafted.picks.length;
  return order[index] === view.you ? index : undefined;
}

/**
 * After the start, "Get ready" for this long (the other phone hears of the start by a poke), then
 * the coin: flip and hold end exactly as the first pick's extra time does (DRAFT_LEAD_MS), so the
 * first drafter still has the whole DRAFT_PICK_MS once the coin is read.
 */
export const DRAFT_TOSS_READY_MS = DRAFT_LEAD_MS - TOSS_FLIP_MS - TOSS_HOLD_MS;

/**
 * The live draft's coin toss on the server's clock, from the first pick's deadline (the start plus
 * DRAFT_LEAD_MS + DRAFT_PICK_MS), the same moments on both phones; none once a pick is in.
 */
export function draftTossOf(view: StartView): TossTimes | undefined {
  const drafted = view.drafted;
  if (drafted === null || drafted.picks.length > 0 || drafted.pickBy === null) return undefined;
  const startedAt = drafted.pickBy - DRAFT_PICK_MS - DRAFT_LEAD_MS;
  const flipAt = startedAt + DRAFT_TOSS_READY_MS;
  return { flipAt, landAt: flipAt + TOSS_FLIP_MS, doneAt: flipAt + TOSS_FLIP_MS + TOSS_HOLD_MS };
}

/** What the draft screen shows for `view` with `seconds` left on the pick due. */
export function draftStepViewOf(
  view: StartView,
  seconds: number | undefined,
  roster: readonly string[],
  serverNow?: () => number,
): DraftStepView | undefined {
  const draft = seatedDraft(view);
  if (draft === undefined) return undefined;
  // A rematch is on the match before's rules: said, so nobody is surprised (as the lineups did).
  const rematch = view.rematchOf === null ? '' : 'Rematch, same rules · ';
  const suggestion = suggestionIn(draft, roster);
  const autoPick = autoPickOf(view);
  const times = serverNow === undefined ? undefined : draftTossOf(view);
  return {
    draft,
    rulesLine: `${rematch}${setupLine(view.format, view.bestOf)} · ${PICKING_CHOICES.draft.text}`,
    them: { name: draftFriendOf(view), bot: false },
    ...(suggestion === undefined ? {} : { suggestion }),
    ...(seconds === undefined ? {} : { seconds, pickSeconds: DRAFT_PICK_MS / 1000 }),
    ...(autoPick === undefined ? {} : { autoPick }),
    ...(times === undefined || serverNow === undefined
      ? {}
      : { toss: { key: view.id, times, now: serverNow } }),
  };
}

/** The player's latest pick that the clock took for them, or undefined when there is none. */
export function autoPickOf(view: StartView): DraftStepView['autoPick'] {
  const drafted = view.drafted;
  if (drafted === null) return undefined;
  const order = draftOrder(drafted.first, drafted.size);
  const mine = drafted.auto.filter((index) => order[index] === view.you);
  const index = mine.length === 0 ? undefined : Math.max(...mine);
  const ball = index === undefined ? undefined : drafted.picks[index];
  return index === undefined || ball === undefined ? undefined : { index, ball };
}

/**
 * Whether `next` is older than the view in hand (`held`): the same drafted start with fewer picks
 * (a read sent before the player's pick went in, answered after it). It is dropped, never drawn,
 * so the draft never goes a pick back with Take live again.
 */
export function isOlderDraft(held: StartView | undefined, next: StartView): boolean {
  if (held?.id !== next.id || held.drafted === null || next.drafted === null) return false;
  return next.drafted.picks.length < held.drafted.picks.length;
}

/**
 * Ms until the next moment the clock decides on this start, as of `now` (server time): the lineups'
 * deadline, or a drafted pick running out, whichever comes first and is still ahead; the latest
 * when both are past. Nobody pokes these, so a paced screen reads just after (ADR 0099).
 */
export function nextDeadlineIn(view: StartView, now: number): number {
  const at = [view.deadline, view.drafted?.pickBy ?? null].filter((one) => one !== null);
  const ahead = at.filter((one) => one > now);
  return (ahead.length > 0 ? Math.min(...ahead) : Math.max(...at)) - now;
}
