// A draft against the bot in the browser (ADR 0095): the series it is for, both sides' picks so
// far and whose turn it is. Pure, so the draft's bookkeeping is tested without a DOM: the bot's
// picks are the ones a verifier makes again from the series seed; a save is put back only when it
// is a draft the rules allow, with the bot's picks its own; and the finished draft is a series setup
// `verifySeries` accepts.
import { botDraftPick, draftViewOf, hardDraft } from '../sim/bot-draft.ts';
import { standingOf, type Standing } from '../sim/counter-map.ts';
import {
  draftOrder,
  draftSizeFor,
  draftTurn,
  firstDrafterOf,
  poolOf,
  recordDraftPick,
  startDraft,
  takenOf,
  type DraftSize,
  type DraftState,
} from '../sim/draft.ts';
import { RULESET_VERSION } from '../sim/ruleset.ts';
import { botSeedOf } from '../sim/series-seeds.ts';
import { asBestOf, type BestOf, type Format, type SeriesSetup, type Side } from '../sim/series.ts';

/** A draft's formats: its rounds are Reveal's or Showdown's (Blind sets an order, never drafts). */
export type DraftFormat = Exclude<Format, 'blind'>;

export interface DraftSession {
  /** The series seed: the toss, the bot's draft stream and every round's seed. */
  readonly seed: number;
  /** The bot's level, which drafts and then plays the rounds. */
  readonly level: string;
  readonly format: DraftFormat;
  readonly bestOf: BestOf;
  readonly size: DraftSize;
  readonly draft: DraftState;
}

/** A new draft for a series of these rules, the toss already made by the seed. */
export function beginDraft(
  seed: number,
  level: string,
  format: DraftFormat,
  bestOf: BestOf,
): DraftSession {
  const size = draftSizeFor(bestOf);
  return { seed, level, format, bestOf, size, draft: startDraft(firstDrafterOf({ seed }), size) };
}

/** Who picks next: the player (`a`), the bot (`b`), or undefined once the draft is done. */
export const turnOf = (session: DraftSession): Side | undefined => draftTurn(session.draft);

/** The player's pick. Throws when it isn't their turn or the ball is gone. */
export function pickBall(
  session: DraftSession,
  ball: string,
  roster: readonly string[],
): DraftSession {
  if (turnOf(session) !== 'a') throw new Error('It is not the player’s pick');
  return { ...session, draft: recordDraftPick(session.draft, ball, roster) };
}

/** The ball the bot takes now, or undefined when it isn't its turn. */
export function botBallOf(session: DraftSession, roster: readonly string[]): string | undefined {
  const view = draftViewOf(session.draft, roster, botSeedOf({ seed: session.seed }));
  return view === undefined ? undefined : botDraftPick(session.level, view);
}

/** The bot's due pick made, or the same session when it isn't its turn. */
export function botPicks(session: DraftSession, roster: readonly string[]): DraftSession {
  const ball = botBallOf(session, roster);
  return ball === undefined
    ? session
    : { ...session, draft: recordDraftPick(session.draft, ball, roster) };
}

/**
 * Pick for me: the ball a careful player would take now, by the counter map (the Hard bot's
 * reading, from the player's side), the first of the best in roster order so a tap is predictable.
 */
export function suggestionOf(session: DraftSession, roster: readonly string[]): string | undefined {
  return suggestionIn(session.draft, roster, session.seed);
}

/**
 * Pick for me in any draft seen from side A's seat (a live one too, ADR 0095 phase 2): undefined
 * when it isn't A's pick. `seed` only names the stream; the first of the best is taken.
 */
export function suggestionIn(
  draft: DraftState,
  roster: readonly string[],
  seed = 0,
): string | undefined {
  if (draftTurn(draft) !== 'a') return undefined;
  const { a, b } = draft;
  const weights = hardDraft({
    seed,
    pick: a.length + b.length,
    own: a,
    opponent: b,
    pool: poolOf(draft, roster),
  });
  return weights[0]?.[0];
}

/** How a ball in the pool does against the bot's picks so far: one mark, and the ball it is against. */
export interface Hint {
  readonly standing: Standing;
  /** The bot's ball the mark is against; undefined when even with all of them (or none yet). */
  readonly against: string | undefined;
}

/**
 * A pool ball's hint (ADR 0095): its best standing where it is favoured against one of the bot's
 * balls (a counter to take), else its worst (a ball of theirs that beats it), else even.
 */
export function hintOf(ball: string, theirs: readonly string[]): Hint {
  let best: Hint = { standing: 0, against: undefined };
  let worst: Hint = best;
  for (const against of theirs) {
    const standing = standingOf(ball, against);
    if (standing > best.standing) best = { standing, against };
    if (standing < worst.standing) worst = { standing, against };
  }
  return best.standing > 0 ? best : worst;
}

/**
 * A draft to come back to (feedback 1, 3A): a pick made and picks left. Home offers it as Resume
 * draft, as it offers a held series.
 */
export const isHeldDraft = (session: DraftSession): boolean =>
  takenOf(session.draft).length > 0 && setupOf(session) === undefined;

/** The series the finished draft plays, or undefined while picks are left. */
export function setupOf(session: DraftSession): SeriesSetup | undefined {
  if (turnOf(session) !== undefined) return undefined;
  return {
    ruleset: RULESET_VERSION,
    seed: session.seed,
    a: session.draft.a,
    b: session.draft.b,
    opponent: { kind: 'bot', bot: session.level, lineupSeed: session.seed },
    format: session.format,
    lineup: 'draft',
    draftSize: session.size,
    ...(session.bestOf === 3 ? {} : { bestOf: session.bestOf }),
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isSeed = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 0xffff_ffff;

/**
 * A saved draft put back (ADR 0042), or undefined when it isn't one this build plays: the rules
 * named, and the picks replayed from the start, each in its turn and from the pool, the bot's each
 * the one it makes. Read as untrusted; never throws.
 */
export function restoreDraft(
  raw: unknown,
  roster: readonly string[],
  levels: readonly string[],
): DraftSession | undefined {
  if (!isRecord(raw)) return undefined;
  const { seed, level, format, bestOf, a, b } = raw;
  const length = asBestOf(bestOf);
  if (!isSeed(seed) || typeof level !== 'string' || !levels.includes(level)) return undefined;
  if ((format !== 'reveal' && format !== 'showdown') || length === undefined) return undefined;
  if (!Array.isArray(a) || !Array.isArray(b)) return undefined;
  let session = beginDraft(seed, level, format, length);
  const order = draftOrder(session.draft.first, session.size);
  if (a.length + b.length > order.length) return undefined;
  const next = { a: 0, b: 0 };
  for (const side of order.slice(0, a.length + b.length)) {
    const ball: unknown = (side === 'a' ? a : b)[next[side]];
    next[side]++;
    if (typeof ball !== 'string' || !poolOf(session.draft, roster).includes(ball)) return undefined;
    if (side === 'b' && ball !== botBallOf(session, roster)) return undefined;
    session = { ...session, draft: recordDraftPick(session.draft, ball, roster) };
  }
  return next.a === a.length && next.b === b.length ? session : undefined;
}

/** What a save keeps of a draft: its rules and both sides' picks. */
export function savedDraftOf(session: DraftSession): Readonly<Record<string, unknown>> {
  const { seed, level, format, bestOf, draft } = session;
  return { seed, level, format, bestOf, a: draft.a, b: draft.b };
}
