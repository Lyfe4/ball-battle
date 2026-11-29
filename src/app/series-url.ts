// A best-of-3 series in the URL (ADR 0017, 0019): `?mode=bo3&la=a,b,c&lb=d,e,f&seed=N` holds both
// lineups and the series seed; `fmt=reveal` or `fmt=showdown` names a draft format (none is blind),
// a series with picks adds `picks=x,y,...`, every pick in order (ADR 0019, 0021, 0035), and `v=` names
// the ruleset it was played under (ADR 0022). Side B is always a bot: `bot=` names its level
// (ADR 0035; absent is the first bot, which every older link played), its lineup picked from the
// series seed, or from `bs=` after a rematch kept the lineup (ADR 0022). That is everything that decides a series, so the link
// replays it exactly under that ruleset. `mode=bo5` is the same for a Best of 5 (ADR 0048): five
// balls a lineup, up to eight picks. `draft=6` names a drafted series (ADR 0095): its lineups are
// that many balls, each side's draft picks in order; a link without it is blind. A link with only `mode=bo3` (and perhaps `fmt`), or with
// anything invalid, opens the lineup builder instead.
import {
  DEFAULT_BEST_OF,
  FORMATS,
  isValidLineup,
  winsNeededOf,
  type BestOf,
  type Format,
  type Lineup,
  type Opponent,
  type SeriesSetup,
} from '../sim/series.ts';
import { decodeSeriesSetup } from '../sim/series-decode.ts';
import { asDraftSize } from '../sim/draft.ts';
import { randomBot } from '../sim/bot.ts';
import { parseSeed, parseVersion } from './seed.ts';

export const SERIES_MODE = 'bo3';
/** `mode=` for each length; Best of 3's is the one every older link has. */
const MODES: Readonly<Record<BestOf, string>> = { 3: SERIES_MODE, 5: 'bo5' };

/** The series length a `mode=` names, or undefined when it names no series. */
export function readMode(raw: string | null): BestOf | undefined {
  const name = raw?.trim().toLowerCase();
  if (name === MODES[3]) return 3;
  return name === MODES[5] ? 5 : undefined;
}
const KEYS = {
  mode: 'mode',
  a: 'la',
  b: 'lb',
  seed: 'seed',
  format: 'fmt',
  picks: 'picks',
  step: 'step',
  version: 'v',
  lineupSeed: 'bs',
  bot: 'bot',
  draft: 'draft',
} as const;

/**
 * Retired formats a link may still name, and the format that replaced each. Such a link can't
 * replay under today's rules, so it opens the lineup step with its replacement chosen (ADR 0035).
 */
const RETIRED_FORMATS: Readonly<Record<string, Format>> = { loser: 'showdown' };

/**
 * The best-of-3 setup step a URL is on, past the first (choosing the rules). Only a link that holds
 * a whole series replays one; the others are steps of setting one up. The bot's lineup is never in
 * the URL until the end, so after a reload `answer` and `play` carry on with what the device saved
 * (ADR 0042), or fall back to the lineup when nothing was.
 */
export type SeriesStep = 'lineup' | 'draft' | 'answer' | 'play';
const STEPS: readonly SeriesStep[] = ['lineup', 'draft', 'answer', 'play'];

/** What a URL asks for in best-of-3 mode. */
export interface SeriesLink {
  /** A complete, valid series to replay. */
  readonly setup?: SeriesSetup;
  /** The player's lineup alone, when it is valid but the rest is not: prefills the builder. */
  readonly lineup?: Lineup;
  /** The draft format, when the link names a valid one: preselects it in the builder. */
  readonly format?: Format;
  /** Best of 5 (`mode=bo5`, ADR 0048); absent is Best of 3. */
  readonly bestOf?: BestOf;
  /** The setup step, when the link names one. */
  readonly step?: SeriesStep;
  /**
   * A whole series in a retired format (ADR 0035): the ruleset it was played under, so the route
   * shows the older-link notice before the lineup step, as for any other old replay link.
   */
  readonly retiredFrom?: number;
}

const ids = (raw: string): string[] => raw.split(',').map((id) => id.trim().toLowerCase());

function readLineup(
  raw: string | null,
  validIds: readonly string[],
  size: number,
): Lineup | undefined {
  if (raw === null) return undefined;
  const list = ids(raw);
  return isValidLineup(list, validIds, size) ? list : undefined;
}

/** The format named in the link: blind when absent, undefined when unknown (invalid). */
function readFormat(raw: string | null): Format | undefined {
  if (raw === null || raw.trim() === '') return 'blind';
  const name = raw.trim().toLowerCase();
  return FORMATS.find((format) => format === name);
}

/** The format a retired format's link prefills the lineup step with, if it names one. */
function replacementFormat(raw: string | null): Format | undefined {
  return RETIRED_FORMATS[raw?.trim().toLowerCase() ?? ''];
}

/**
 * Picks a whole series of each format records (ADR 0019, 0021, 0048); a blind series has none.
 * Reveal and Showdown: both sides pick in every round but the last, and a series lasts at least
 * as many rounds as the wins it needs (Best of 3: always 4 picks; Best of 5: 6 to 8). A draft
 * (ADR 0095) brings a ball spare, so its last round is a pick too.
 */
function picksRange(
  format: Format,
  bestOf: BestOf,
  size: number,
): { readonly min: number; readonly max: number } {
  if (format === 'blind') return { min: 0, max: 0 };
  return { min: 2 * winsNeededOf(bestOf), max: 2 * Math.min(bestOf, size - 1) };
}

/**
 * The picks in a link, each a ball from one of the two lineups. Whether each pick was legal is
 * checked when the series replays.
 */
function readPicks(raw: string | null, a: Lineup, b: Lineup): string[] | undefined {
  if (raw === null || raw.trim() === '') return [];
  const list = ids(raw);
  // More than any series records: refused before reading each one.
  if (list.length > 2 * (a.length - 1)) return undefined;
  return list.every((id) => a.includes(id) || b.includes(id)) ? list : undefined;
}

/**
 * Reads a series from URL parameters. Undefined when the URL is not in best-of-3 mode (a quick
 * match link). A typo or tampered value never throws: it just drops what it can't use.
 */
export function parseSeriesParams(
  params: URLSearchParams,
  validIds: readonly string[],
): SeriesLink | undefined {
  const bestOf = readMode(params.get(KEYS.mode));
  if (bestOf === undefined) return undefined;
  // A drafted series (ADR 0095) names its size; a link without one is blind, as every older link.
  const rawDraft = params.get(KEYS.draft);
  const draftSize = rawDraft === null ? undefined : asDraftSize(Number(rawDraft), bestOf);
  const size = draftSize ?? bestOf;
  const a = readLineup(params.get(KEYS.a), validIds, size);
  const b = readLineup(params.get(KEYS.b), validIds, size);
  const seed = parseSeed(params.get(KEYS.seed));
  const format = readFormat(params.get(KEYS.format)) ?? replacementFormat(params.get(KEYS.format));
  const retired = replacementFormat(params.get(KEYS.format)) !== undefined;
  const stepName = params.get(KEYS.step)?.trim().toLowerCase();
  const step = STEPS.find((name) => name === stepName);
  const length = bestOf === DEFAULT_BEST_OF ? {} : { bestOf };
  const named = {
    ...(format === undefined || format === 'blind' ? {} : { format }),
    ...(step === undefined ? {} : { step }),
    ...length,
  };
  if (
    a !== undefined &&
    b !== undefined &&
    seed !== undefined &&
    format !== undefined &&
    !retired
  ) {
    const picks = readPicks(params.get(KEYS.picks), a, b);
    // A reveal link from before ADR 0021 has no picks: it can't replay under the new rules, so it
    // falls back to the lineup, prefilled, like any other link that doesn't hold a whole series.
    const { min, max } = picksRange(format, bestOf, size);
    const valid = picks !== undefined && picks.length >= min && picks.length <= max;
    if (valid) {
      const extra = format === 'blind' ? {} : { format };
      const withPicks = picks.length > 0 ? { picks } : {};
      const ruleset = parseVersion(params.get(KEYS.version));
      // Every link is against the bot; its lineup seed is the series seed unless a rematch
      // kept the lineup it picked for an earlier series (ADR 0022).
      const rawLineupSeed = params.get(KEYS.lineupSeed);
      const lineupSeed = rawLineupSeed === null ? seed : parseSeed(rawLineupSeed);
      // The bot's level; a link from before levels played the first bot. An unknown level is
      // kept, so `verifySeries` refuses the link rather than replaying another bot's series.
      const named = params.get(KEYS.bot)?.trim().toLowerCase() ?? '';
      const bot = named === '' ? randomBot.id : named;
      if (lineupSeed !== undefined) {
        const opponent: Opponent = { kind: 'bot', bot, lineupSeed };
        // Read through the sim's decoder, as a save and verifySeries read a setup.
        const drafted = draftSize === undefined ? {} : { lineup: 'draft' as const, draftSize };
        const decoded = decodeSeriesSetup(
          { ruleset, seed, a, b, opponent, ...extra, ...withPicks, ...length, ...drafted },
          validIds,
        );
        if (decoded.ok) return { setup: decoded.setup };
      }
    }
  }
  const whole = retired && a !== undefined && b !== undefined && seed !== undefined;
  const from = whole ? { retiredFrom: parseVersion(params.get(KEYS.version)) } : {};
  return a === undefined ? named : { lineup: a, ...named, ...from };
}

/** Writes a whole series into URL parameters, replacing any quick-match ones. */
export function writeSeriesParams(params: URLSearchParams, setup: SeriesSetup): void {
  writeSeriesModeParams(params, setup.format, undefined, setup.bestOf);
  params.delete(KEYS.step);
  params.set(KEYS.a, setup.a.join(','));
  params.set(KEYS.b, setup.b.join(','));
  params.set(KEYS.seed, String(setup.seed));
  params.set(KEYS.version, String(setup.ruleset));
  const { opponent } = setup;
  if (opponent.kind === 'bot' && opponent.lineupSeed !== setup.seed) {
    params.set(KEYS.lineupSeed, String(opponent.lineupSeed));
  }
  // The first bot is what a link without `bot=` means, so its links stay as they were.
  if (opponent.kind === 'bot' && opponent.bot !== randomBot.id) params.set(KEYS.bot, opponent.bot);
  if (setup.picks !== undefined && setup.picks.length > 0) {
    params.set(KEYS.picks, setup.picks.join(','));
  }
  if (setup.lineup === 'draft' && setup.draftSize !== undefined) {
    params.set(KEYS.draft, String(setup.draftSize));
  }
}

/** True when two setups are the same series: they write the same link. */
export function sameSeries(first: SeriesSetup, second: SeriesSetup): boolean {
  const link = (setup: SeriesSetup) => {
    const params = new URLSearchParams();
    writeSeriesParams(params, setup);
    return params.toString();
  };
  return link(first) === link(second);
}

/**
 * Series mode with nothing decided yet (building a lineup, or a series in progress): its length
 * (Best of 3 unless named) and the chosen format. The bot's lineup is not written until the series
 * ends, so the address bar never gives it away.
 */
export function writeSeriesModeParams(
  params: URLSearchParams,
  format?: Format,
  step?: SeriesStep,
  bestOf: BestOf = DEFAULT_BEST_OF,
): void {
  clearMatchParams(params);
  params.delete(KEYS.step);
  // A named screen (`view=pick`, the manual) would open instead of the series (route.ts).
  params.delete('view');
  params.set(KEYS.mode, MODES[bestOf]);
  if (format !== undefined && format !== 'blind') params.set(KEYS.format, format);
  if (step !== undefined) params.set(KEYS.step, step);
}

/** Removes every series parameter, for switching back to a quick match. */
export function clearSeriesParams(params: URLSearchParams): void {
  params.delete(KEYS.mode);
  params.delete(KEYS.a);
  params.delete(KEYS.b);
  params.delete(KEYS.format);
  params.delete(KEYS.picks);
  params.delete(KEYS.step);
  params.delete(KEYS.version);
  params.delete(KEYS.lineupSeed);
  params.delete(KEYS.bot);
  params.delete(KEYS.draft);
}

function clearMatchParams(params: URLSearchParams): void {
  params.delete('a');
  params.delete('b');
  params.delete(KEYS.a);
  params.delete(KEYS.b);
  params.delete(KEYS.seed);
  params.delete(KEYS.format);
  params.delete(KEYS.picks);
  params.delete(KEYS.version);
  params.delete(KEYS.lineupSeed);
  params.delete(KEYS.bot);
  params.delete(KEYS.draft);
}
