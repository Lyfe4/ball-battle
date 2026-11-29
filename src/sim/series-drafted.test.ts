import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from './balls/index.ts';
import { botDraftPick, draftViewOf } from './bot-draft.ts';
import { botFor, botPick } from './bot.ts';
import {
  draftSizeFor,
  draftTurn,
  firstDrafterOf,
  poolOf,
  recordDraftPick,
  startDraft,
} from './draft.ts';
import { RULESET_VERSION } from './ruleset.ts';
import { decodeSeriesSetup } from './series-decode.ts';
import { matchWorld, playToEnd, verifySeries } from './series-verify.ts';
import {
  awaitingPick,
  lineupSizeOf,
  nextMatch,
  outcomeOf,
  pickedRoundsOf,
  recordOutcome,
  recordPick,
  remainingOf,
  setupWithPicks,
  startSeries,
  type BestOf,
  type Format,
  type SeriesSetup,
} from './series.ts';
import { WHOLE_RUN_TIMEOUT_MS } from './test-support.ts';

const ROSTER = [...BALL_LOOKUP.keys()];

/** A drafted series against `bot` (side A takes the first ball left), before any round pick. */
function drafted(bot: string, seed: number, bestOf: BestOf, format: Format): SeriesSetup {
  const size = draftSizeFor(bestOf);
  let draft = startDraft(firstDrafterOf({ seed }), size);
  while (draftTurn(draft) !== undefined) {
    const view = draftViewOf(draft, ROSTER, seed);
    const ball = view === undefined ? poolOf(draft, ROSTER)[0] : botDraftPick(bot, view);
    draft = recordDraftPick(draft, ball ?? '', ROSTER);
  }
  return {
    ruleset: RULESET_VERSION,
    seed,
    a: draft.a,
    b: draft.b,
    opponent: { kind: 'bot', bot, lineupSeed: seed },
    format,
    lineup: 'draft',
    draftSize: size,
    ...(bestOf === 3 ? {} : { bestOf }),
  };
}

/** Plays the series as the game would (side A: its last ball left; the bot: its own picks). */
function withPicks(setup: SeriesSetup): SeriesSetup {
  const bot = botFor(setup.opponent);
  let state = startSeries(setup);
  for (;;) {
    const due = awaitingPick(state);
    if (due !== undefined) {
      const ball = due === 'b' ? botPick(bot, state) : remainingOf(state, 'a').at(-1);
      state = recordPick(state, ball ?? '');
      continue;
    }
    const match = nextMatch(state);
    if (match === undefined) return setupWithPicks(state);
    const end = playToEnd(matchWorld(match, BALL_LOOKUP), BALL_LOOKUP);
    if (end.match.status !== 'finished') throw new Error('A match ended without a result');
    state = recordOutcome(state, outcomeOf(end.match.result, end));
  }
}

describe('drafted series (ADR 0095)', () => {
  it('brings the draft size, and every round is a pick', () => {
    const setup = drafted('normal', 4, 5, 'reveal');
    expect(lineupSizeOf(setup)).toBe(6);
    expect(pickedRoundsOf(setup)).toBe(5);
    const { lineup, draftSize, ...rest } = setup;
    expect([lineup, draftSize]).toEqual(['draft', 6]);
    expect(pickedRoundsOf({ ...rest, a: setup.a.slice(0, 5) })).toBe(4);
  });

  it(
    'plays and verifies a whole drafted series against each level, in Reveal and Showdown',
    () => {
      for (const bot of ['easy', 'normal', 'hard']) {
        for (const format of ['reveal', 'showdown'] as const) {
          for (const bestOf of [3, 5] as const) {
            const setup = withPicks(drafted(bot, 7, bestOf, format));
            const verdict = verifySeries(setup, BALL_LOOKUP);
            expect(verdict.ok).toBe(true);
            if (!verdict.ok) continue;
            expect(verdict.state.winner).toBeDefined();
            // A ball played in a round is one its side drafted, never the other side's.
            for (const round of verdict.state.rounds) {
              expect(setup.a).toContain(round.a);
              expect(setup.b).toContain(round.b);
            }
          }
        }
      }
    },
    WHOLE_RUN_TIMEOUT_MS,
  );

  it('refuses a bot lineup that is not its draft, and a ball in both lineups', () => {
    const setup = drafted('hard', 9, 5, 'reveal');
    const reordered = { ...setup, b: [...setup.b].reverse() };
    expect(verifySeries(reordered, BALL_LOOKUP)).toMatchObject({
      ok: false,
      reason: 'Side B is not the draft the hard bot makes',
    });
    const shared = { ...setup, a: [setup.b[0] ?? '', ...setup.a.slice(1)] };
    expect(verifySeries(shared, BALL_LOOKUP)).toMatchObject({
      ok: false,
      reason: 'A drafted ball is in both lineups',
    });
  });

  it('refuses a draft against the first bot, which never drafts', () => {
    const setup = drafted('hard', 9, 5, 'reveal');
    const first = { ...setup, opponent: { kind: 'bot', bot: 'random', lineupSeed: 9 } };
    expect(verifySeries(first, BALL_LOOKUP)).toMatchObject({ ok: false });
  });
});

describe('reading a drafted setup', () => {
  const base = drafted('normal', 3, 5, 'showdown');
  const reasonOf = (raw: unknown) => {
    const decoded = decodeSeriesSetup(raw, ROSTER);
    return decoded.ok ? 'ok' : decoded.reason;
  };

  it('keeps a draft and its size, and stores a blind lineup as none', () => {
    const decoded = decodeSeriesSetup(base, ROSTER);
    expect(decoded.ok && decoded.setup.lineup).toBe('draft');
    expect(decoded.ok && decoded.setup.draftSize).toBe(6);
    const blind = {
      ...base,
      lineup: 'blind',
      draftSize: undefined,
      a: base.a.slice(0, 5),
      b: base.b.slice(0, 5),
    };
    const plain = decodeSeriesSetup(blind, ROSTER);
    expect(plain.ok && 'lineup' in plain.setup).toBe(false);
  });

  it('reads a setup that names no lineup as blind, as every series before the draft', () => {
    const old = {
      ...base,
      lineup: undefined,
      draftSize: undefined,
      a: base.a.slice(0, 5),
      b: base.b.slice(0, 5),
    };
    const decoded = decodeSeriesSetup(old, ROSTER);
    expect(decoded.ok && decoded.setup.lineup).toBeUndefined();
    expect(reasonOf({ ...old, a: base.a })).toBe(
      'A lineup is not 5 different balls from the roster',
    );
  });

  it('refuses a draft without its size, a size not above the length, and an unknown kind', () => {
    expect(reasonOf({ ...base, draftSize: undefined })).toBe('Not a draft size the game plays');
    expect(reasonOf({ ...base, draftSize: 5 })).toBe('Not a draft size the game plays');
    expect(reasonOf({ ...base, draftSize: 7 })).toBe('Not a draft size the game plays');
    expect(reasonOf({ ...base, lineup: 'auction' })).toBe('Unknown way to make lineups');
    expect(reasonOf({ ...base, lineup: undefined })).toBe('Only a draft has a draft size');
  });

  it('refuses a drafted Blind series: a draft plays Reveal or Showdown', () => {
    expect(reasonOf({ ...base, format: 'blind' })).toBe('A draft plays Reveal or Showdown');
    expect(reasonOf({ ...base, format: undefined })).toBe('A draft plays Reveal or Showdown');
  });

  it('accepts ranked rules only at their defaults, stored as none', () => {
    const decoded = decodeSeriesSetup({ ...base, showTwo: false, fightsPerRound: 1 }, ROSTER);
    expect(decoded.ok && Object.keys(decoded.setup)).not.toContain('showTwo');
    expect(decoded.ok && Object.keys(decoded.setup)).not.toContain('fightsPerRound');
    expect(reasonOf({ ...base, showTwo: true })).toBe('Show two is not played yet');
    expect(reasonOf({ ...base, fightsPerRound: 3 })).toBe(
      'More than one fight a round is not played yet',
    );
  });

  it('allows a pick in every round of a draft, and no more', () => {
    const played = withPicks(base);
    expect(played.picks?.length).toBeGreaterThan(0);
    expect(reasonOf(played)).toBe('ok');
    expect(reasonOf({ ...base, picks: Array.from({ length: 11 }, () => base.a[0]) })).toBe(
      'More picks than any series makes',
    );
  });

  it('needs a toss seed for a server draft in Showdown too', () => {
    const rounds = [1, 2, 3, 4, 5];
    expect(reasonOf({ ...base, seeds: { rounds, bot: 1 } })).toBe('A draft needs a toss seed');
    expect(reasonOf({ ...base, seeds: { rounds, bot: 1, toss: 2 } })).toBe('ok');
  });
});
