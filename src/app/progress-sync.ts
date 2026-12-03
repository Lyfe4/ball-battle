// The player's progress follows them (ADR 0102): what they have seen (facts, progress-facts.ts) and
// their bot picks (bot-picks.ts) go to their profile, and what the profile holds comes back. Online
// code only (ADR 0094): the main chunk keeps the facts on the device as before and says when a
// series is over (progress-moments.ts).
//
// - `/me` brings the profile's facts: the device learns them (a union), or, under a newer generation
//   than it last knew ("Show all tips again" on another device), drops its own and takes the
//   account's. A device that never synced (or knew another identity) learns them and sends its own:
//   progress made while nobody was signed in joins the next player on this device (a session that
//   ended wiped the last player's, who-am-i.ts).
// - It writes only what the profile lacks, and only at a moment: right after `/me`, at a series'
//   result, and as the page is hidden or closed (a `keepalive` request). Never on a timer, never a
//   retry loop: a failed write leaves the difference for the next moment.
import type { ApiResult } from './api.ts';
import type { BotPicks } from './bot-picks.ts';
import { absorbFacts, adoptFacts, deviceFacts, factsMissing } from './holder-facts.ts';
import type { FactHolder } from './progress-facts.ts';
import {
  MOST_FACTS_SENT,
  type Progress,
  type ProgressResponse,
  type ProgressWrite,
} from '../api/progress.ts';

/** The generation this device last synced under (wiped with every `ballbattle.*` key). */
export const PROGRESS_SYNC_STORAGE_KEY = 'ballbattle.progressSync';

export type SyncStorage = () => Pick<Storage, 'getItem' | 'setItem'>;

export interface ProgressSyncHost {
  readonly holders: readonly FactHolder[];
  readonly bot: Pick<BotPicks, 'unsent' | 'answered'>;
  readonly storage: SyncStorage;
  /** POST me/progress; `leaving`: as the page is hidden or closed (`keepalive`). */
  send(body: ProgressWrite, leaving: boolean): Promise<ApiResult<ProgressResponse | undefined>>;
}

export interface ProgressSync {
  /** `/me` answered for a player: their profile's progress (absent from an older server). */
  heard(progress: Progress | undefined): void;
  /** A moment to write what the profile lacks; `leaving` as the page is hidden or closed. */
  write(leaving?: boolean): Promise<void>;
  /**
   * "Show all tips again" for the player (ADR 0102): their profile starts a new generation, now or,
   * where it can't be sent yet, at the next `/me` or write.
   */
  reset(): Promise<void>;
}

/** What the device keeps: the generation it last synced under, and a reset not yet sent. */
interface Synced {
  readonly generation?: number | undefined;
  /** "Show all tips again" was pressed before the account heard of it: sent at the next `/me`. */
  readonly reset?: boolean | undefined;
}

function readSynced(storage: SyncStorage): Synced {
  try {
    const { generation, reset } = Object(
      JSON.parse(storage().getItem(PROGRESS_SYNC_STORAGE_KEY) ?? 'null'),
    ) as Synced;
    return { generation: Number.isInteger(generation) ? generation : undefined, reset };
  } catch {
    return {};
  }
}

function storeSynced(storage: SyncStorage, synced: Synced): void {
  try {
    storage().setItem(PROGRESS_SYNC_STORAGE_KEY, JSON.stringify(synced));
  } catch {
    // Not remembered: the next visit learns the profile's set again, a union, so nothing is lost.
  }
}

export function createProgressSync(host: ProgressSyncHost): ProgressSync {
  /** What the profile holds, as its last answer said: undefined until `/me` says this page. */
  let known: ReadonlySet<string> | undefined;
  let generation = 0;
  let writing: Promise<unknown> | undefined;

  /**
   * The profile's set, as an answer gives it: learnt, or taken whole under a newer generation. A
   * reset not yet sent (ADR 0102) stays until the generation moves on (sent, or done on another
   * device), and meanwhile the set it will empty is never learnt back.
   */
  function learn(progress: Progress, before: number | undefined): void {
    const reset = readSynced(host.storage).reset === true && progress.generation === before;
    if (before !== undefined && progress.generation > before) {
      adoptFacts(host.holders, progress.facts);
    } else if (!reset) absorbFacts(host.holders, progress.facts);
    known = new Set(progress.facts);
    generation = progress.generation;
    storeSynced(host.storage, { generation, reset });
  }

  /** One write at a time: the answer, or nothing for a failure (the next moment tries again). */
  async function post(body: ProgressWrite, leaving: boolean) {
    const sending = host.send(body, leaving);
    writing = sending;
    try {
      const answer = await sending;
      return answer.ok ? answer.body : undefined;
    } finally {
      writing = undefined;
    }
  }

  async function write(leaving: boolean): Promise<void> {
    if (known === undefined || writing !== undefined) return;
    // A reset the account hasn't had (ADR 0102) empties its set first; facts wait for the next write.
    const reset = readSynced(host.storage).reset === true;
    const missing = reset ? [] : factsMissing(deviceFacts(host.holders), known);
    const tally = host.bot.unsent();
    if (!reset && missing.length === 0 && tally === undefined) return;
    // At most one write's worth, which stays under the route's 64 KiB, as much as a `keepalive`
    // request may carry (Fetch) as the page closes; the rest at once, or at the next visit.
    const facts = missing.slice(0, MOST_FACTS_SENT);
    const answer = await post(
      { generation, facts, ...(reset ? { reset } : {}), ...(tally === undefined ? {} : { tally }) },
      leaving,
    );
    if (answer === undefined) return;
    const { tally: outcome, ...progress } = answer;
    if (tally !== undefined && outcome !== undefined) host.bot.answered(tally, outcome);
    learn(progress, generation);
    // More than one write's worth (a long-lived device's first sync): the rest at once.
    if (!leaving && missing.length > facts.length) await write(false);
  }

  return {
    heard(progress) {
      if (progress === undefined) return;
      learn(progress, readSynced(host.storage).generation);
      void write(false);
    },
    write: (leaving = false) => write(leaving),
    async reset() {
      const { generation: synced } = readSynced(host.storage);
      // A device that never synced holds no player's progress: its own reset is the whole of it.
      if (synced === undefined) return;
      // Kept until the account has it, so a page closed or offline meanwhile sends it next visit.
      storeSynced(host.storage, { generation: synced, reset: true });
      await writing;
      await write(false);
    },
  };
}
