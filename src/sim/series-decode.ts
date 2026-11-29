// Reading a series setup from outside (ADR 0022): a link, a save, or later a server's request
// body. It is the one decoder of untrusted series data: `verifySeries` runs it first, and the
// browser's save and link code read through it, so a field means the same everywhere. It checks
// the setup's form (every field a known one of the right kind, lineups of different balls from
// the roster, an opponent and format the game knows); whether the picks are legal and the bot's
// are its own is for `verifySeries`, which plays the series. It never throws, and it bounds its
// work before reading a list, so hostile input costs nothing.
import { BOTS } from './bot.ts';
import {
  asDraftSize,
  DEFAULT_FIGHTS_PER_ROUND,
  DEFAULT_SHOW_TWO,
  type DraftSize,
} from './draft.ts';
import {
  asBestOf,
  DEFAULT_BEST_OF,
  FORMATS,
  isValidLineup,
  type BestOf,
  type Format,
  type Opponent,
  type SeriesSeeds,
  type SeriesSetup,
} from './series.ts';

export type DecodedSetup =
  | { readonly ok: true; readonly setup: SeriesSetup }
  | { readonly ok: false; readonly reason: string };

/** Every field a setup may have (SeriesSetup). */
const FIELDS = [
  'ruleset',
  'seed',
  'a',
  'b',
  'opponent',
  'format',
  'picks',
  'bestOf',
  'seeds',
  'lineup',
  'draftSize',
  'showTwo',
  'fightsPerRound',
];

const refuse = (reason: string): DecodedSetup => ({ ok: false, reason });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A 32-bit unsigned integer: a seed, a ruleset, a lineup seed. */
export const isUint32 = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 0xffff_ffff;

/** `value` as a list of roster ids no longer than `most`, else undefined. */
function idsOf(value: unknown, roster: readonly string[], most: number): string[] | undefined {
  if (!Array.isArray(value) || value.length > most) return undefined;
  const ids: string[] = [];
  for (const id of value as readonly unknown[]) {
    if (typeof id !== 'string' || !roster.includes(id)) return undefined;
    ids.push(id);
  }
  return ids;
}

function opponentOf(value: unknown): Opponent | string {
  if (!isRecord(value)) return 'Unknown opponent kind';
  const allowed = value['kind'] === 'bot' ? ['kind', 'bot', 'lineupSeed'] : ['kind'];
  if (value['kind'] !== 'bot' && value['kind'] !== 'player') return 'Unknown opponent kind';
  const extra = Object.keys(value).find((key) => !allowed.includes(key));
  if (extra !== undefined) return `Unknown opponent field "${extra}"`;
  if (value['kind'] === 'player') return { kind: 'player' };
  const { bot, lineupSeed } = value;
  if (typeof bot !== 'string' || !BOTS.has(bot)) return `No bot "${String(bot)}"`;
  if (!isUint32(lineupSeed)) return 'The lineup seed is not a 32-bit integer';
  return { kind: 'bot', bot, lineupSeed };
}

/**
 * A server series' seeds (ADR 0052): exactly the seeds the series uses, so a stored setup has one
 * form and no rule quietly falls back to the series seed. One per round; a toss for Reveal or a
 * draft (who drafts first, ADR 0095) only; a bot seed only for a bot that makes choices (any format but Blind).
 */
function seedsOf(
  value: unknown,
  length: BestOf,
  format: Format,
  opponent: Opponent,
  drafted: boolean,
): SeriesSeeds | string {
  if (!isRecord(value)) return 'The seeds are not an object';
  const extra = Object.keys(value).find((key) => !['rounds', 'toss', 'bot'].includes(key));
  if (extra !== undefined) return `Unknown seeds field "${extra}"`;
  const { rounds, toss, bot } = value;
  // Length first, so a huge list costs nothing; `Array.from` reads a hole as undefined.
  const list = Array.isArray(rounds) && rounds.length === length ? Array.from(rounds) : [];
  if (list.length !== length || !list.every(isUint32)) {
    return 'The round seeds are not one 32-bit integer per round';
  }
  const tossed = format === 'reveal' || drafted;
  if (tossed && !isUint32(toss)) {
    return drafted ? 'A draft needs a toss seed' : 'A Reveal series needs a toss seed';
  }
  if (!tossed && toss !== undefined) return 'Only a Reveal series or a draft has a toss seed';
  const chooses = opponent.kind === 'bot' && format !== 'blind';
  if (chooses && !isUint32(bot)) return 'A bot that chooses needs a bot seed';
  if (!chooses && bot !== undefined) return 'Only a bot that chooses has a bot seed';
  return {
    rounds: list,
    ...(isUint32(toss) ? { toss } : {}),
    ...(isUint32(bot) ? { bot } : {}),
  };
}

/**
 * A setup's drafted lineups (ADR 0095): undefined for blind ones (no `lineup`, or `blind`, which
 * stores as none), else a draft and its size, which it must name: a size the game plays at that
 * length, larger than it. Or why not.
 */
function draftOf(
  raw: Record<string, unknown>,
  length: BestOf,
): { readonly lineup: 'draft'; readonly draftSize: DraftSize } | undefined | string {
  const { lineup, draftSize } = raw;
  if (lineup === undefined || lineup === 'blind') {
    return draftSize === undefined ? undefined : 'Only a draft has a draft size';
  }
  if (lineup !== 'draft') return 'Unknown way to make lineups';
  const size = asDraftSize(draftSize, length);
  return size === undefined ? 'Not a draft size the game plays' : { lineup, draftSize: size };
}

/**
 * Ranked's round rules (ADR 0095) are in the setup's type but not played yet: only their defaults
 * are accepted (and stored as none), anything else is refused rather than played as something else.
 */
function laterRulesOf(raw: Record<string, unknown>): string | undefined {
  const { showTwo, fightsPerRound } = raw;
  if (showTwo !== undefined && showTwo !== DEFAULT_SHOW_TWO) return 'Show two is not played yet';
  if (fightsPerRound !== undefined && fightsPerRound !== DEFAULT_FIGHTS_PER_ROUND) {
    return 'More than one fight a round is not played yet';
  }
  return undefined;
}

/**
 * The setup `raw` holds, as a fresh object with exactly its fields, or why it isn't one. The
 * roster is the ids a lineup may use, in the order the bot picks from.
 */
export function decodeSeriesSetup(raw: unknown, roster: readonly string[]): DecodedSetup {
  if (!isRecord(raw)) return refuse('The series is not an object');
  const unknown = Object.keys(raw).find((key) => !FIELDS.includes(key));
  if (unknown !== undefined) return refuse(`Unknown field "${unknown}"`);
  const { ruleset, seed, a, b, format, picks, bestOf, seeds } = raw;
  if (!isUint32(ruleset)) return refuse('The ruleset is not a 32-bit unsigned integer');
  if (!isUint32(seed)) return refuse('The seed is not a 32-bit unsigned integer');
  // Absent is Best of 3, as every series before ADR 0048.
  const length = bestOf === undefined ? DEFAULT_BEST_OF : asBestOf(bestOf);
  if (length === undefined) return refuse('The series is not Best of 3 or Best of 5');
  const drafting = draftOf(raw, length);
  if (typeof drafting === 'string') return refuse(drafting);
  const later = laterRulesOf(raw);
  if (later !== undefined) return refuse(later);
  const size = drafting?.draftSize ?? length;
  const lineupA = idsOf(a, roster, size);
  const lineupB = idsOf(b, roster, size);
  if (
    lineupA === undefined ||
    lineupB === undefined ||
    !isValidLineup(lineupA, roster, size) ||
    !isValidLineup(lineupB, roster, size)
  ) {
    return refuse(`A lineup is not ${String(size)} different balls from the roster`);
  }
  if (drafting !== undefined && lineupA.some((id) => lineupB.includes(id))) {
    return refuse('A drafted ball is in both lineups');
  }
  const opponent = opponentOf(raw['opponent']);
  if (typeof opponent === 'string') return refuse(opponent);
  const named = FORMATS.find((name) => name === format);
  if (format !== undefined && named === undefined) return refuse('Unknown format');
  if (drafting !== undefined && (named ?? 'blind') === 'blind') {
    return refuse('A draft plays Reveal or Showdown');
  }
  // Both sides pick in every round with a choice: no series makes more (series-url.ts).
  const most = 2 * Math.min(length, size - 1);
  if (Array.isArray(picks) && picks.length > most)
    return refuse('More picks than any series makes');
  const made = picks === undefined ? undefined : idsOf(picks, roster, most);
  if (picks !== undefined && made === undefined) {
    return refuse('The picks are not balls from the roster');
  }
  const own =
    seeds === undefined
      ? undefined
      : seedsOf(seeds, length, named ?? 'blind', opponent, drafting !== undefined);
  if (typeof own === 'string') return refuse(own);
  // One stored form per series (ADR 0051): a field holding its default is left out, so a setup
  // written with `bestOf: 3`, `format: 'blind'` or no picks stores and compares like one without.
  return {
    ok: true,
    setup: {
      ruleset,
      seed,
      a: lineupA,
      b: lineupB,
      opponent,
      ...(named === undefined || named === 'blind' ? {} : { format: named }),
      ...(made === undefined || made.length === 0 ? {} : { picks: made }),
      ...(length === DEFAULT_BEST_OF ? {} : { bestOf: length }),
      ...(drafting ?? {}),
      ...(own === undefined ? {} : { seeds: own }),
    },
  };
}

/** `decodeSeriesSetup` over JSON text, refusing text that isn't JSON. */
export function parseSeriesSetup(json: string, roster: readonly string[]): DecodedSetup {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return refuse('The series is not valid JSON');
  }
  return decodeSeriesSetup(raw, roster);
}
