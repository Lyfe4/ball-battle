// How each bot level drafts (ADR 0095): a weighting of the pool for every draft pick, read from the
// same counter map the game shows, drawn on a seeded stream of its own, so a pick is a pure function
// of the series and a verifier makes the same one (ADR 0022). Plain arithmetic on the map's level
// odds (bot-model.ts), which every engine computes alike. Pure and seeded, like the rest of the sim.
import type { Weights } from './bot.ts';
import { bestBy, blend, draw, LEVEL_SALTS, uniform } from './bot-draw.ts';
import { mapOdds } from './bot-model.ts';
import {
  draftSteps,
  draftTurn,
  poolOf,
  recordDraftPick,
  startDraft,
  type DraftState,
} from './draft.ts';
import type { Side } from './series.ts';
import { deriveSeed } from './rng.ts';

/** Everything a bot may know at its draft pick: both sides' picks so far and what is left. */
export interface DraftView {
  /** The seed of its choice stream (`botSeedOf`). */
  readonly seed: number;
  /** 0-based, counting both sides' picks: the pick being made. */
  readonly pick: number;
  /** The bot's balls so far, in the order it took them. */
  readonly own: readonly string[];
  /** The opponent's balls so far. */
  readonly opponent: readonly string[];
  /** The balls still in the pool, in the roster's order. */
  readonly pool: readonly string[];
}

/** Keeps the draft's draws apart from every other stream a bot draws on. */
const DRAFT_SALT = 0xd2af7;

/** How often Easy takes a ball that counters one of theirs, when it can; otherwise anything. */
export const EASY_COUNTER_SHARE = 0.35;
/** How often Normal takes its best counter to what it sees; otherwise anything. */
export const NORMAL_DRAFT_SHARE = 0.75;

/** How far `ball` is favoured over `against`, in round odds above even: 0 when it isn't. */
const edgeOver = (ball: string, against: string) => {
  const odds = mapOdds(ball, against);
  return odds > 0.5 ? odds - 0.5 : 0;
};

/** The mean over `opponent` of the best odds `own` has against each: how well it answers them. */
function coverage(own: readonly string[], opponent: readonly string[]): number {
  if (own.length === 0 || opponent.length === 0) return 0;
  let sum = 0;
  for (const against of opponent) sum += Math.max(...own.map((ball) => mapOdds(ball, against)));
  return sum / opponent.length;
}

/** What a ball is worth against what they hold: its counters, less what counters it. */
const againstTheirs = (ball: string, opponent: readonly string[]) =>
  opponent.reduce((sum, y) => sum + edgeOver(ball, y) - 0.5 * edgeOver(y, ball), 0);

/**
 * Easy: close to random, with some sense. Now and then it takes a ball that beats one of theirs
 * (EASY_COUNTER_SHARE); otherwise any ball left.
 */
export function easyDraft(view: DraftView): Weights {
  const counters = view.pool.filter((ball) => view.opponent.some((y) => edgeOver(ball, y) > 0));
  if (counters.length === 0) return uniform(view.pool);
  return blend(EASY_COUNTER_SHARE, uniform(counters), uniform(view.pool));
}

/**
 * Normal: counters what it sees. Its best pick by the map against their balls so far (counters,
 * less exposure to them), NORMAL_DRAFT_SHARE of the time; otherwise any ball. Before they have
 * picked anything, any ball.
 */
export function normalDraft(view: DraftView): Weights {
  if (view.opponent.length === 0) return uniform(view.pool);
  const best = uniform(bestBy(view.pool, (ball) => againstTheirs(ball, view.opponent)));
  return blend(NORMAL_DRAFT_SHARE, best, uniform(view.pool));
}

/**
 * Hard: counters and covers its weaknesses. A ball's value is its counters to their balls (less
 * exposure), the counters to its own balls it takes away from them, and how much better its
 * lineup then answers the balls still in the pool. It takes the best, at random among equals.
 */
export function hardDraft(view: DraftView): Weights {
  const value = (ball: string) =>
    againstTheirs(ball, view.opponent) +
    0.6 * view.own.reduce((sum, mine) => sum + edgeOver(ball, mine), 0) +
    0.3 * (coverage([...view.own, ball], view.pool) - coverage(view.own, view.pool));
  return uniform(bestBy(view.pool, value));
}

/** Each level's draft, by bot id. The first bot (old links only) never drafts. */
const DRAFTS: ReadonlyMap<string, (view: DraftView) => Weights> = new Map([
  ['easy', easyDraft],
  ['normal', normalDraft],
  ['hard', hardDraft],
]);

/** Whether the bot named `id` drafts. */
export const botDrafts = (id: string): boolean => DRAFTS.has(id);

/** The weights of the bot named `id` for a draft pick. Throws for a bot that never drafts. */
export function draftWeights(id: string, view: DraftView): Weights {
  const weights = DRAFTS.get(id);
  if (weights === undefined) throw new Error(`The ${id} bot doesn't draft`);
  return weights(view);
}

/** The ball the bot named `id` takes: a seeded draw from its weights. */
export function botDraftPick(id: string, view: DraftView): string {
  const salt = LEVEL_SALTS[id] ?? 0;
  return draw(draftWeights(id, view), deriveSeed([view.seed, salt, DRAFT_SALT, view.pick]));
}

/**
 * What the bot (side B) may know at its due draft pick, or undefined when it isn't due: the seed
 * is its choice stream's (`botSeedOf`).
 */
export function draftViewOf(
  draft: DraftState,
  roster: readonly string[],
  seed: number,
): DraftView | undefined {
  if (draftTurn(draft) !== 'b') return undefined;
  return {
    seed,
    pick: draft.a.length + draft.b.length,
    own: draft.b,
    opponent: draft.a,
    pool: poolOf(draft, roster),
  };
}

/**
 * Whether side B's balls are the ones the bot named `id` drafts against side A's, pick by pick, in
 * a draft `first` started: what a verifier checks of a drafted series against a bot.
 */
export function isBotDraft(
  id: string,
  first: Side,
  a: readonly string[],
  b: readonly string[],
  roster: readonly string[],
  seed: number,
): boolean {
  const steps = draftSteps(first, a, b);
  if (steps === undefined || !botDrafts(id)) return false;
  let draft = startDraft(first, a.length);
  for (const { side, ball } of steps) {
    const view = draftViewOf(draft, roster, seed);
    if (side === 'b' && (view === undefined || botDraftPick(id, view) !== ball)) return false;
    if (!poolOf(draft, roster).includes(ball)) return false;
    draft = recordDraftPick(draft, ball, roster);
  }
  return true;
}
