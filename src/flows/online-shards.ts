// Which CI shard runs each online flow (`*.online.test.ts`): CI's online job runs as three shards
// in parallel, each with its own local Supabase and `netlify dev`, and a job with the old required
// name passes only if all three do. Files are spread by measured time, not by count: each shard's
// files add up to about the same. The seconds are each file's median over six green CI runs
// (2026-11-26; challenge-on-end estimated); re-balance when a shard runs much longer than the others.
// `online-shards.test.ts` fails when a file is in no shard or in two, so a new flow always runs.
// CI imports `shardFiles` (node strips the types) and passes that shard's files to `vitest run`.

/** Each shard's files, by name in src/flows, with their measured seconds. */
export const ONLINE_SHARDS: readonly (readonly (readonly [file: string, seconds: number])[])[] = [
  [
    ['live-match-blocked.online.test.ts', 307],
    ['rematch.online.test.ts', 100],
    ['inbox-poke.online.test.ts', 94],
    ['rematch-anywhere.online.test.ts', 59],
    ['live-sync.online.test.ts', 23],
    // Measured locally (2026-11-28): three two-phone flows, two waiting out a minute and 30 s.
    ['pair-invite.online.test.ts', 160],
    // Estimated (2026-11-30): three Best of 5 drafts to round 1, one waiting out the last pick,
    // and a toss or two tried again for the other player to pick last; and a Showdown to its
    // opening picks (2026-12-06, estimated a minute more).
    ['live-draft-end.online.test.ts', 210],
    // Estimated (2026-11-27): six two-phone flows with sign-ins, about a minute each. Moved here
    // (2026-12-02) to make room for friend-presence's four minutes.
    ['friend-states.online.test.ts', 120],
  ],
  [
    ['live-match.online.test.ts', 230],
    // Its pick that runs out waits 8 s longer since 20 s a pick (2026-11-30).
    ['live-draft.online.test.ts', 166],
    ['challenge-on-end.online.test.ts', 120],
    ['sign-in.online.test.ts', 18],
    // Measured locally (2026-11-29): three phones asleep past a clock, a minute or more each; the
    // draft's sleep is half a minute longer (2026-11-30, estimated), and a minute more at 20 s a pick.
    ['phone-sleep.online.test.ts', 334],
    // Estimated (2026-12-01): two phones, a reload watched 22 s, a leave seen after the grace.
    ['friend-status.online.test.ts', 75],
    // Estimated (2026-12-03): three flows of two phones with two or three sign-ins, 30 s each.
    ['progress.online.test.ts', 90],
  ],
  [
    ['slime-live.online.test.ts', 167],
    ['friend-challenge.online.test.ts', 134],
    ['friend-rematch.online.test.ts', 121],
    ['turns.online.test.ts', 24],
    ['rematch-yes-away.online.test.ts', 12],
    ['friends.online.test.ts', 12],
    ['online-failures.online.test.ts', 5],
    // Estimated (2026-11-28): one two-phone flow through a lineup, offline and back, about 40 s.
    ['offline-lineup.online.test.ts', 40],
    // Estimated (2026-11-27): one two-phone flow with two sign-ins, about 90 s.
    ['one-game.online.test.ts', 90],
    // Measured locally (2026-11-29): four two-phone flows, each ended by a Leave.
    ['leave-and-return.online.test.ts', 38],
    // Estimated (2026-11-29): three phones signed in, a send by turns and a live one, about 60 s.
    ['live-beside-turns.online.test.ts', 60],
    // Estimated (2026-11-29): one drafted live match to its first pick, about a minute.
    ['coin-toss.online.test.ts', 60],
    // Measured locally (2026-12-02): two phones; a page hidden past its grace, a ping lost and
    // watched a minute and a half, five reloads watched; about four minutes.
    ['friend-presence.online.test.ts', 235],
  ],
];

/** The files of shard `n` (1-based), as paths `vitest run` takes. */
export function shardFiles(n: number): string[] {
  const shard = ONLINE_SHARDS[n - 1];
  if (shard === undefined) throw new Error(`No online shard ${String(n)}`);
  return shard.map(([file]) => `src/flows/${file}`);
}
