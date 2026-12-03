// "Your picks" for Profile (ADR 0102, amending ADR 0024's addendum of 2026-11-29): how often the
// player sent a ball the counter map favoured, on every device as one total.
//
// - Online rounds are counted from the server's own series (game.rounds of the player's counted
//   series), each by the counter map of that series' own ruleset (`rulesets/r<N>/marks.json`,
//   written by `pnpm ruleset:freeze` beside its bundle). Nothing is stored for them, and a round
//   watched on two devices is one row, so it counts once.
// - Bot rounds never reach the server (ADR 0088): each device sends its own running totals with its
//   progress writes (game.pick_tallies), and the profile keeps what was folded from old devices.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { PickCounts } from '../api/record.ts';
import { ApiError } from './http-error.ts';
import { rulesetsDir } from './rulesets.ts';

/** The rounds of one pairing, from one side, under one ruleset: how often it was played. */
export interface PlayedPair {
  readonly ruleset: number;
  /** The player's side in those series. */
  readonly you: 'a' | 'b';
  readonly a: string;
  readonly b: string;
  readonly rounds: number;
}

/** A ruleset's favoured ball per pairing, keyed by the two ids sorted and joined by `|`. */
export type Marks = ReadonlyMap<string, string>;

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** The online rounds and those in which the player's ball was the favoured one. Pure. */
export function onlinePicks(
  pairs: readonly PlayedPair[],
  marks: (ruleset: number) => Marks,
): PickCounts {
  let rounds = 0;
  let favoured = 0;
  for (const pair of pairs) {
    rounds += pair.rounds;
    const mine = pair.you === 'a' ? pair.a : pair.b;
    if (pair.a !== pair.b && marks(pair.ruleset).get(pairKey(pair.a, pair.b)) === mine) {
      favoured += pair.rounds;
    }
  }
  return { rounds, favoured };
}

const loaded = new Map<string, Promise<Marks>>();

async function load(file: string, version: number): Promise<Marks> {
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(file, 'utf8'));
  } catch {
    throw new ApiError(500, 'ruleset_missing', `Ruleset ${String(version)} has no marks here`);
  }
  const { ruleset, favoured } = (raw ?? {}) as { ruleset?: unknown; favoured?: unknown };
  if (ruleset !== version || typeof favoured !== 'object' || favoured === null) {
    throw new ApiError(500, 'ruleset_missing', `Ruleset ${String(version)}'s marks don't read`);
  }
  return new Map(
    Object.entries(favoured).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
}

/** A ruleset's marks, read once per function instance; a missing file is never a fallback. */
export function rulesetMarks(version: number, dir = rulesetsDir()): Promise<Marks> {
  const file = join(dir, `r${String(version)}`, 'marks.json');
  let marks = loaded.get(file);
  if (marks === undefined) {
    marks = load(file, version);
    // A failed read is not kept: the next request tries again.
    marks.catch(() => loaded.delete(file));
    loaded.set(file, marks);
  }
  return marks;
}

/** Every ruleset's marks the pairs need, then their count. */
export async function onlinePicksOf(
  pairs: readonly PlayedPair[],
  dir = rulesetsDir(),
): Promise<PickCounts> {
  const versions = [...new Set(pairs.map((pair) => pair.ruleset))];
  const all = new Map<number, Marks>();
  for (const version of versions) all.set(version, await rulesetMarks(version, dir));
  return onlinePicks(pairs, (version) => all.get(version) ?? new Map());
}
