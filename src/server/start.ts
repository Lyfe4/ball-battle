// Lineups picked together (ADR 0080): a start's read and its moves. Reading it is the player
// opening the lineup (kept as the first time, before the deadline only), and settles a clock that
// ran out. A move is the lineup so far or the lineup locked in; the second lock makes the series at
// once, the one who locked last marked as arrived. What a player sees of a start is their own draft
// and whether the other is ready, never the other's balls. A drafted start (ADR 0095 phase 2,
// start-draft.ts) is picked in turns instead, in view of each other: every pick is public, and
// the last one makes the series.
import {
  DRAFT_ARRIVE_MS,
  startLineupMs,
  type StartMove,
  type StartLeave,
  type StartPick,
  type StartView,
} from '../api/start.ts';
import type { BestOf, Format, Side } from '../sim/index.ts';
import { checkLineup } from './challenges.ts';
import type { Config } from './config.ts';
import type { TransactionSql } from './db.ts';
import { insertStart, markOpened, startRow, writeDraft, type StartRow } from './db/starts.ts';
import { ApiError, type Deps } from './http.ts';
import { CURRENT_RULESET, rulesetSim } from './rulesets.ts';
import { draftPlanFor, settleDraftIn, takeDraftPick } from './start-draft.ts';
import { forfeitAsLeft, makeSeries, settleStart, startDue } from './start-settle.ts';
import { other, sideOf } from './view.ts';

/**
 * A new start between two players who agreed to play live; returns its id. It drafts (ADR 0095)
 * when today's ruleset can; else both pick at once (ADR 0080).
 */
export async function openStart(
  db: TransactionSql,
  config: Config,
  input: {
    readonly players: Readonly<Record<Side, string>>;
    readonly format: Format;
    readonly bestOf: BestOf;
    readonly rematchOf?: string;
  },
): Promise<string> {
  const draft = await draftPlanFor(config, input.bestOf);
  if (draft === undefined) {
    return insertStart(db, { ...input, lineupMs: startLineupMs(input.bestOf) });
  }
  return insertStart(db, { ...input, lineupMs: DRAFT_ARRIVE_MS, draft });
}

export function viewOfStart(row: StartRow, side: Side): StartView {
  const made = row.seriesId !== null;
  const sides: readonly Side[] = ['a', 'b'];
  return {
    id: row.id,
    you: side,
    format: row.format,
    bestOf: row.bestOf,
    they: row.names[other(side)],
    deadline: row.deadline,
    now: row.now,
    // A drafted start has no lineup so far: its balls are `drafted.picks`. (Once made, the row holds
    // the series' lineups, a Best of 5 draft's 6 balls: never a lineup of `bestOf` the page reads.)
    draft: row.draft === null ? row.drafts[side] : [],
    seq: row.seqs[side],
    locked: row.locked[side],
    theirsLocked: row.locked[other(side)],
    seriesId: row.seriesId,
    // A draft has no lineup finished by side: its clock's picks are `drafted.auto`.
    filled:
      made && row.draft === null ? sides.filter((one) => row.opened[one] && !row.locked[one]) : [],
    missed: made ? sides.filter((one) => !row.opened[one]) : [],
    rematchOf: row.rematchOf,
    drafted:
      row.draft === null
        ? null
        : {
            size: row.draft.size,
            first: row.draft.first,
            picks: row.draft.picks,
            auto: row.draft.auto,
            pickBy: made ? null : row.draft.pickBy,
          },
  };
}

/** The start as one of its players sees it, or a 404 for anyone else. */
function playerOf(row: StartRow | undefined, userId: string) {
  const side = row === undefined ? undefined : sideOf(row.players, userId);
  if (row === undefined || side === undefined) {
    throw new ApiError(404, 'not_found', 'No such start');
  }
  return { row, side };
}

/**
 * `side` leaves the draft of `row` (held): the clock takes every pick left, the series is made, and
 * `side` loses it by forfeit (`left`); a series the last pick already made is lost the same way.
 */
async function leaveDraft(db: TransactionSql, config: Config, row: StartRow, side: Side) {
  if (row.seriesId !== null) {
    // The last pick made the match just before the Leave: leaving it loses it all the same.
    await forfeitAsLeft(db, row.seriesId, side);
    return;
  }
  const { row: finished } = await settleDraftIn(db, config, row, true);
  await makeSeries(db, config, finished, undefined, side);
}

/** A lineup so far: at most `bestOf` different balls of today's roster. */
async function checkDraft(lineup: readonly string[], bestOf: number): Promise<void> {
  const { ROSTER } = await rulesetSim(CURRENT_RULESET);
  const valid =
    lineup.length <= bestOf &&
    new Set(lineup).size === lineup.length &&
    lineup.every((ball) => ROSTER.includes(ball));
  if (!valid) {
    throw new ApiError(400, 'bad_request', `A lineup is up to ${String(bestOf)} different balls`);
  }
}

/** GET: opens the lineup for the reader, and makes the series if the clock has run out. */
export async function readStart(deps: Deps, id: string, userId: string): Promise<StartView> {
  const { side } = playerOf(await startRow(deps.sql, id), userId);
  if (!(await settleStart(deps.sql, deps.config, id))) {
    await markOpened(deps.sql, id, side);
  }
  return viewOfStart(playerOf(await startRow(deps.sql, id), userId).row, side);
}

/**
 * POST: the lineup so far, or locked in. Past the deadline the clock decides first, and the answer
 * says what it made. Retries and double taps change nothing more.
 */
export async function moveStart(
  deps: Deps,
  id: string,
  userId: string,
  move: StartMove | StartPick | StartLeave,
): Promise<StartView> {
  return deps.sql.begin(async (db) => {
    const { row: before, side } = playerOf(await startRow(db, id, true), userId);
    if ((before.draft === null) !== 'lineup' in move) {
      throw new ApiError(409, 'conflict', 'This start picks its lineups the other way');
    }
    if ('leave' in move) {
      await leaveDraft(db, deps.config, before, side);
      return viewOfStart(playerOf(await startRow(db, id), userId).row, side);
    }
    if ('pick' in move) {
      if (before.seriesId !== null) return viewOfStart(before, side);
      const taken = await takeDraftPick(db, deps.config, before, side, move);
      if (taken.done) await makeSeries(db, deps.config, taken.row);
      return viewOfStart(playerOf(await startRow(db, id), userId).row, side);
    }
    if (before.seriesId === null && before.now >= before.deadline) {
      await makeSeries(db, deps.config, before);
    } else if (before.seriesId === null && !before.locked[side]) {
      if (move.lock) await checkLineup(move.lineup, before.bestOf);
      else await checkDraft(move.lineup, before.bestOf);
      await writeDraft(db, id, side, move);
      const after = playerOf(await startRow(db, id), userId).row;
      if (startDue(after)) await makeSeries(db, deps.config, after, side);
    }
    return viewOfStart(playerOf(await startRow(db, id), userId).row, side);
  });
}
