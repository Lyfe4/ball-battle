// The live draft on the server (ADR 0095 phase 2): a start whose lineups are drafted in turns
// instead of picked at once. Its plan is fixed at the agreement: the series' id and seed key (so
// the toss is the series' own toss seed: the side it does not show first drafts first), the draft
// size and the first pick's deadline. Each pick is written in a transaction holding the start's
// row, after the clock has settled (draft-clock.ts); the last pick makes the series.
import { DRAFT_LEAD_MS, DRAFT_PICK_MS, type StartPick } from '../api/start.ts';
import type { BestOf, DraftSize, Side } from '../sim/index.ts';
import type { Config } from './config.ts';
import type { TransactionSql } from './db.ts';
import { startRow, writeDraftClock, writeDraftPick, type StartRow } from './db/starts.ts';
import { draftDue, settleDraft } from './draft-clock.ts';
import { ApiError } from './http-error.ts';
import { CURRENT_RULESET, rulesetSim, type FrozenSim } from './rulesets.ts';
import { seedKey } from './series-move.ts';
import { seedFor } from './seeds.ts';

/** What a new drafted start is given (db/starts.ts `NewStart.draft`). */
export interface DraftPlan {
  readonly size: DraftSize;
  readonly first: Side;
  readonly firstPickMs: number;
  readonly seriesKey: string;
  readonly keyId: string;
}

/**
 * Today's ruleset's bundle, if it knows the draft. A bundle frozen before the draft (ruleset 25
 * and older) can't verify a drafted series, so its starts pick lineups at once as before.
 */
async function draftingSim(): Promise<FrozenSim | undefined> {
  const sim = await rulesetSim(CURRENT_RULESET);
  const parts: Partial<FrozenSim> = sim;
  const knows =
    typeof parts.draftOrder === 'function' &&
    typeof parts.firstDrafterOf === 'function' &&
    typeof parts.draftSizeFor === 'function';
  return knows ? sim : undefined;
}

/** The draft a new live start plays, or undefined when this ruleset can't draft. */
export async function draftPlanFor(config: Config, bestOf: BestOf): Promise<DraftPlan | undefined> {
  const sim = await draftingSim();
  if (sim === undefined) return undefined;
  const seriesKey = crypto.randomUUID();
  const keyId = config.currentSeedKey.id;
  const toss = await seedFor(await seedKey(config, keyId), seriesKey, 'toss', 0);
  return {
    size: sim.draftSizeFor(bestOf),
    first: sim.firstDrafterOf({ seed: 0, seeds: { rounds: [], toss } }),
    firstPickMs: DRAFT_LEAD_MS + DRAFT_PICK_MS,
    seriesKey,
    keyId,
  };
}

/** Who picks at each step of `row`'s draft, and the pool, by the start's ruleset's own rules. */
export async function rulesOf(
  row: StartRow,
): Promise<{ readonly order: readonly Side[]; readonly roster: readonly string[] }> {
  const sim = await rulesetSim(CURRENT_RULESET);
  if (row.draft === null) throw new Error('Not a drafted start');
  return { order: sim.draftOrder(row.draft.first, row.draft.size), roster: sim.ROSTER };
}

const factsOf = (row: StartRow, order: readonly Side[]) => {
  if (row.draft === null) throw new Error('Not a drafted start');
  return {
    order,
    picks: row.draft.picks,
    auto: row.draft.auto,
    pickBy: row.draft.pickBy,
    arriveBy: row.deadline,
    opened: row.opened,
    now: row.now,
  };
};

/** Whether a drafted start's clock has something to decide, or its series is due. */
export const draftStartDue = (row: StartRow): boolean =>
  row.draft !== null &&
  row.seriesId === null &&
  draftDue({ ...factsOf(row, []), total: 2 * row.draft.size });

/**
 * The clock's picks written for `row` (held by the caller), as of now (`finish`: every pick left, a
 * player having left). Returns the row as it stands after, and whether its draft is done (every
 * pick in, or a player missed the start).
 */
export async function settleDraftIn(
  db: TransactionSql,
  config: Config,
  row: StartRow,
  finish = false,
): Promise<{ readonly row: StartRow; readonly done: boolean }> {
  const draft = row.draft;
  if (draft === null || row.seriesId !== null) return { row, done: false };
  const { order, roster } = await rulesOf(row);
  const key = await seedKey(config, draft.keyId);
  const seeds = await Promise.all(
    order.map((_, index) => seedFor(key, draft.seriesKey, 'draft', index)),
  );
  const settled = settleDraft(factsOf(row, order), roster, (index) => seeds[index] ?? 0, finish);
  if (settled.picks.length !== draft.picks.length || settled.pickBy !== draft.pickBy) {
    await writeDraftClock(db, row.id, draft.picks.length, settled);
  }
  const after = (await startRow(db, row.id)) ?? row;
  return { row: after, done: settled.done };
}

/**
 * `side` takes `pick.pick` as pick `pick.index`, in a transaction holding the row. The clock settles
 * first (a pick after its deadline finds it taken). A pick that is no longer the next one (a retry,
 * a double tap, a stale tab) changes nothing; a pick out of turn or of a ball not in the pool is
 * refused. Returns the row after, and whether the draft is done.
 */
export async function takeDraftPick(
  db: TransactionSql,
  config: Config,
  row: StartRow,
  side: Side,
  pick: StartPick,
): Promise<{ readonly row: StartRow; readonly done: boolean }> {
  const settled = await settleDraftIn(db, config, row);
  const draft = settled.row.draft;
  if (settled.done || draft === null) return settled;
  if (pick.index !== draft.picks.length) return settled;
  const { order, roster } = await rulesOf(settled.row);
  if (order[pick.index] !== side) {
    throw new ApiError(409, 'not_your_turn', 'It is the other player’s pick');
  }
  if (!roster.includes(pick.pick) || draft.picks.includes(pick.pick)) {
    throw new ApiError(400, 'bad_request', 'That ball is not in the pool');
  }
  const ball = pick.pick;
  await writeDraftPick(db, row.id, side, { ball, index: pick.index, pickMs: DRAFT_PICK_MS });
  const after = (await startRow(db, row.id)) ?? settled.row;
  return { row: after, done: (after.draft?.picks.length ?? 0) >= order.length };
}
