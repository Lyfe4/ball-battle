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
/**
 * Facts in a write as the page closes: a `keepalive` request may carry 64 KiB in all (Fetch), so it
 * stays well under; the rest waits for the next visit.
 */
export const MOST_FACTS_LEAVING = 300;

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
  /** "Show all tips again" for the player (ADR 0102): their profile starts a new generation. */
  reset(): Promise<boolean>;
}

function storedGeneration(storage: SyncStorage): number | undefined {
  try {
    const raw: unknown = JSON.parse(storage().getItem(PROGRESS_SYNC_STORAGE_KEY) ?? 'null');
    const generation = (raw as { generation?: unknown } | null)?.generation;
    return Number.isInteger(generation) && (generation as number) >= 0
      ? (generation as number)
      : undefined;
  } catch {
    return undefined;
  }
}

function storeGeneration(storage: SyncStorage, generation: number): void {
  try {
    storage().setItem(PROGRESS_SYNC_STORAGE_KEY, JSON.stringify({ generation }));
  } catch {
    // Not remembered: the next visit learns the profile's set again, a union, so nothing is lost.
  }
}

export function createProgressSync(host: ProgressSyncHost): ProgressSync {
  /** What the profile holds, as its last answer said: undefined until `/me` says this page. */
  let known: ReadonlySet<string> | undefined;
  let generation = 0;
  let writing: Promise<unknown> | undefined;

  /** The profile's set, as an answer gives it: learnt, or taken whole under a newer generation. */
  function learn(progress: Progress, before: number | undefined): void {
    if (before !== undefined && progress.generation > before) {
      adoptFacts(host.holders, progress.facts);
    } else absorbFacts(host.holders, progress.facts);
    known = new Set(progress.facts);
    generation = progress.generation;
    storeGeneration(host.storage, generation);
  }

  async function write(leaving: boolean): Promise<void> {
    if (known === undefined || writing !== undefined) return;
    const missing = factsMissing(deviceFacts(host.holders), known);
    const tally = host.bot.unsent();
    if (missing.length === 0 && tally === undefined) return;
    const facts = missing.slice(0, leaving ? MOST_FACTS_LEAVING : MOST_FACTS_SENT);
    const sending = host.send(
      { generation, facts, ...(tally === undefined ? {} : { tally }) },
      leaving,
    );
    writing = sending;
    let answer: Awaited<typeof sending>;
    try {
      answer = await sending;
    } finally {
      writing = undefined;
    }
    if (!answer.ok || answer.body === undefined) return;
    const { tally: outcome, ...progress } = answer.body;
    if (tally !== undefined && outcome !== undefined) host.bot.answered(tally, outcome);
    learn(progress, generation);
    // More than one write's worth (a long-lived device's first sync): the rest at once.
    if (!leaving && missing.length > facts.length) await write(false);
  }

  return {
    heard(progress) {
      if (progress === undefined) return;
      learn(progress, storedGeneration(host.storage));
      void write(false);
    },
    write: (leaving = false) => write(leaving),
    async reset() {
      if (known === undefined) return false;
      await writing;
      const answer = await host.send({ generation, facts: [], reset: true }, false);
      if (!answer.ok || answer.body === undefined) return false;
      learn(answer.body, generation);
      return true;
    },
  };
}
