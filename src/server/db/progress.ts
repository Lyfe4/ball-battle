// A player's progress write (ADR 0102) in one statement: the session's profile (while signed in,
// never marked seen and never touching `active_at`, so it pokes nobody), the write counted against
// LIMITS.progress, the facts unioned in under the row lock, and the device's "Your picks" tally
// kept at its highest. Union and "keep the highest" are order-free and safe to repeat, so a retry,
// a double send, two devices at once and answers out of order all land exactly once. A
// read-modify-write in TypeScript would lose one of two writes at once; it is never done.
import { MOST_FACTS_KEPT, type DeviceTally, type ProgressWrite } from '../../api/progress.ts';
import type { Sql, TransactionSql } from '../db.ts';
import { ApiError } from '../http-error.ts';
import { countedAs, type ReadCount } from '../read-count.ts';
import { sessionLive, type Profile, type Reader } from './profiles.ts';

type Db = Sql | TransactionSql;

/**
 * Devices a player's tallies keep apart: a device new beyond these folds the longest idle into the
 * profile's totals in the same statement (the sweep folds any idle for 180 days, `foldIdleTallies`).
 */
export const MOST_DEVICES = 32;
/** Days a device's tally may sit unwritten before the sweep folds it. */
export const TALLY_IDLE_DAYS = 180;

export interface Written {
  readonly profile: Profile | undefined;
  readonly generation: number;
  readonly facts: readonly string[];
  /** Undefined without a tally; false when the device was folded away (ADR 0102). */
  readonly tallyKnown: boolean | undefined;
  readonly spent: { readonly count: number; readonly retry: number } | undefined;
}

interface Row {
  readonly name: string;
  readonly username: string | null;
  readonly account: boolean;
  readonly progress: string[];
  readonly generation: number;
  readonly tally_known: boolean;
  readonly spent_count: number | null;
  readonly spent_retry: number | null;
}

const isFull = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  (error as { code?: unknown }).code === '23514' &&
  (error as { constraint_name?: unknown }).constraint_name === 'profiles_progress_size';

const NO_TALLY: DeviceTally = { device: '', series: 0, rounds: 0, favoured: 0, first: false };

/** Writes `write` for the reader, counted as `count`. Refused over the limit: nothing written. */
export async function writeProgress(
  sql: Db,
  reader: Reader,
  write: ProgressWrite,
  count: ReadCount,
): Promise<Written> {
  const user = reader.userId;
  const facts = write.reset === true ? [] : [...write.facts];
  const reset = write.reset === true;
  const has = write.tally !== undefined;
  const tally = write.tally ?? NO_TALLY;
  const device = has ? tally.device : null;
  const allowed = sql`exists (select 1 from allowed)`;
  let rows: Row[];
  try {
    rows = await sql<Row[]>`
      with live as (
        select user_id, coalesce(username, display_name) as name, username,
          account_at is not null as account, progress, progress_generation
        from game.profiles where user_id = ${user}::uuid and ${sessionLive(sql, reader.sessionId)}
      ), ${countedAs(sql, user, count, () => sql`exists (select 1 from live)`)},
      allowed as (select 1 from spent where count <= ${count.limit.max}),
      before as (
        select series from game.pick_tallies where user_id = ${user}::uuid and device = ${device}::uuid
      ), crowd as (
        select device from game.pick_tallies where user_id = ${user}::uuid
      ), fold as (
        delete from game.pick_tallies f
        where f.user_id = ${user}::uuid and ${allowed} and ${has && tally.first}::boolean
          and not exists (select 1 from before) and (select count(*) from crowd) >= ${MOST_DEVICES}
          and f.device = (select device from game.pick_tallies
            where user_id = ${user}::uuid order by written_at, device limit 1)
        returning f.rounds, f.favoured
      ), tallied as (
        insert into game.pick_tallies as t (user_id, device, series, rounds, favoured)
        select ${user}::uuid, ${device}::uuid, ${tally.series}::int, ${tally.rounds}::int,
          ${tally.favoured}::int
        where ${allowed} and ${has}::boolean and (${tally.first}::boolean or exists (select 1 from before))
        on conflict (user_id, device) do update
          set series = excluded.series, rounds = excluded.rounds, favoured = excluded.favoured,
            written_at = now()
          where excluded.series > t.series
        returning 1
      ), written as (
        update game.profiles p
        set progress = case
            when p.progress_generation <> ${write.generation}::int then p.progress
            when ${reset}::boolean then '{}'::text[]
            else (select coalesce(array_agg(distinct f order by f), '{}'::text[])
              from unnest(p.progress || ${facts}::text[]) as f)
          end,
          progress_generation = case
            when p.progress_generation = ${write.generation}::int and ${reset}::boolean
              then p.progress_generation + 1
            else p.progress_generation
          end,
          picks_rounds = p.picks_rounds + coalesce((select sum(rounds) from fold), 0),
          picks_favoured = p.picks_favoured + coalesce((select sum(favoured) from fold), 0)
        from live
        where p.user_id = live.user_id and ${allowed}
          and ((p.progress_generation = ${write.generation}::int
              and (${reset}::boolean or not (p.progress @> ${facts}::text[])))
            or exists (select 1 from fold))
        returning p.progress, p.progress_generation
      )
      select live.name, live.username, live.account,
        coalesce(written.progress, live.progress) as progress,
        coalesce(written.progress_generation, live.progress_generation) as generation,
        (${tally.first}::boolean or exists (select 1 from before)) as tally_known,
        (select count from spent) as spent_count, (select retry from spent) as spent_retry
      from live left join written on true`;
  } catch (error) {
    if (isFull(error)) {
      throw new ApiError(400, 'progress_full', 'This profile holds as much progress as it can');
    }
    throw error;
  }
  const [row] = rows;
  if (row === undefined) {
    return {
      profile: undefined,
      generation: 0,
      facts: [],
      tallyKnown: undefined,
      spent: undefined,
    };
  }
  return {
    profile: { userId: user, name: row.name, username: row.username, account: row.account },
    generation: row.generation,
    facts: row.progress,
    tallyKnown: has ? row.tally_known : undefined,
    spent:
      row.spent_count === null
        ? undefined
        : { count: row.spent_count, retry: row.spent_retry ?? 1 },
  };
}

/**
 * The sweep's part (ADR 0102): tallies no device has written for TALLY_IDLE_DAYS fold into their
 * player's totals, at most `limit` at a time, in one statement. A device folded away that writes
 * again is told so and starts afresh with only what it never sent, so nothing counts twice.
 */
export async function foldIdleTallies(sql: Sql, limit: number): Promise<number> {
  const [row] = await sql<{ readonly folded: number }[]>`
    with fold as (
      delete from game.pick_tallies t
      where (t.user_id, t.device) in (
        select user_id, device from game.pick_tallies
        where written_at < now() - make_interval(days => ${TALLY_IDLE_DAYS})
        order by written_at limit ${limit}
        for update skip locked)
      returning t.user_id, t.rounds, t.favoured
    ), sums as (
      select user_id, sum(rounds)::int as rounds, sum(favoured)::int as favoured
      from fold group by user_id
    ), added as (
      update game.profiles p
      set picks_rounds = p.picks_rounds + sums.rounds,
        picks_favoured = p.picks_favoured + sums.favoured
      from sums where p.user_id = sums.user_id
      returning 1
    )
    select (select count(*)::int from fold) as folded`;
  return row?.folded ?? 0;
}

/**
 * "Switch to it?" (ADR 0079): the guest about to be deleted gives the account its progress first,
 * the facts unioned in and each device's tally kept at its highest, in one statement of the
 * switch's transaction. Copied, not moved: the guest's own rows go with the guest, so a failed
 * deletion rolls the copy back and leaves nothing half done.
 */
export async function copyProgress(db: Db, guest: string, account: string): Promise<void> {
  await db`
    with tallies as (
      insert into game.pick_tallies as t (user_id, device, series, rounds, favoured, written_at)
      select ${account}::uuid, device, series, rounds, favoured, written_at
      from game.pick_tallies where user_id = ${guest}::uuid
      on conflict (user_id, device) do update
        set series = excluded.series, rounds = excluded.rounds, favoured = excluded.favoured,
          written_at = greatest(t.written_at, excluded.written_at)
        where excluded.series > t.series
      returning 1
    ), them as (
      select progress, picks_rounds, picks_favoured from game.profiles where user_id = ${guest}::uuid
    ), joined as (
      select coalesce(array_agg(distinct f order by f), '{}'::text[]) as facts
      from game.profiles p, unnest(p.progress || (select progress from them)) as f
      where p.user_id = ${account}::uuid
    )
    update game.profiles p
    set progress = case when cardinality((select facts from joined)) <= ${MOST_FACTS_KEPT}
        then (select facts from joined) else p.progress end,
      picks_rounds = p.picks_rounds + (select picks_rounds from them),
      picks_favoured = p.picks_favoured + (select picks_favoured from them)
    where p.user_id = ${account}::uuid and exists (select 1 from them)`;
}
