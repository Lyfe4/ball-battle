// No dead ends (a standing rule): every moment of every series offers the player a way forward.
// Walks every format through every outcome order (wins either way, draws, sudden death) and every
// pick, played live and replayed from its link, at each moment the screen can show: a round being
// fought, its result (also as Resume shows it, with the round recorded), and the end. Each moment's
// actions must be non-empty outside a fight, and each must actually lead on.
import { describe, expect, it } from 'vitest';
import {
  advanceSession,
  beginSession,
  pickInSession,
  resolvePicks,
  showBotBallNow,
  withLinkPicks,
  type SeriesSession,
} from '../../app/series-session.ts';
import { FIRST_SERIES, STARTER_TRIO } from '../../app/first-series-setup.ts';
import { firstSeriesSeed } from '../../app/first-series-seed.ts';
import { BALL_LOOKUP, BALLS } from '../../sim/balls/index.ts';
import { easyBot, randomBot } from '../../sim/bot.ts';
import { RULESET_VERSION } from '../../sim/ruleset.ts';
import {
  FORMATS,
  recordOutcome,
  setupWithPicks,
  type Outcome,
  type SeriesSetup,
} from '../../sim/series.ts';
import { seriesScreenOf, type SeriesScreen } from './series-view.ts';

const setupOf = (format: (typeof FORMATS)[number], b: SeriesSetup['b']): SeriesSetup => ({
  ruleset: RULESET_VERSION,
  seed: 11,
  a: ['brawler', 'archer', 'magnet'],
  b,
  opponent: { kind: 'bot', bot: randomBot.id, lineupSeed: 11 },
  ...(format === 'blind' ? {} : { format }),
});

const LINEUPS: readonly SeriesSetup['b'][] = [
  ['thorns', 'speedster', 'frost'],
  ['ghost', 'necromancer', 'quake'],
];
/** At most this many draws per series: enough for a replay, two, and sudden death. */
const MAX_DRAWS = 3;

/**
 * How widely a walk branches. A Best of 3 is walked in full; a Best of 5 (ADR 0048) has too many
 * paths for that, so it tries the first two balls of every pick and at most one draw, which still
 * reaches every round, every score and both forced last rounds.
 */
interface Breadth {
  readonly draws: number;
  readonly picks: number;
}
const FULL: Breadth = { draws: MAX_DRAWS, picks: Infinity };

/** The guided first series (ADR 0090) is walked as its screen shows it. */
let guided = false;

/** The screen at this moment: settled says whether the match on screen has ended. */
const screenOf = (session: SeriesSession, settled: boolean): SeriesScreen =>
  seriesScreenOf({
    state: session.state,
    current: session.current,
    settled,
    linkState: withLinkPicks(session),
    guided,
  });

interface Walked {
  /** Every moment checked. */
  moments: number;
  /** Decided series with the outcomes that decided them, to replay from their links. */
  decided: { setup: SeriesSetup; outcomes: readonly Outcome[] }[];
  /** Moments with nothing to do. */
  deadEnds: string[];
}

/**
 * From a session with a match on screen: checks the fight, then each outcome's result screen, and
 * follows every action it offers. `outcomes` fixes the results (a link replay); else every outcome
 * is tried.
 */
function walk(
  session: SeriesSession,
  walked: Walked,
  path: readonly Outcome[],
  outcomes?: readonly Outcome[],
  breadth: Breadth = FULL,
): void {
  const fight = screenOf(session, false);
  walked.moments += 1;
  if (session.current === undefined || fight.phase !== 'playing') {
    walked.deadEnds.push(`${path.join('')}: no match to fight`);
    return;
  }
  const draws = path.filter((outcome) => outcome === 'draw').length;
  const tries: readonly Outcome[] =
    outcomes !== undefined
      ? [outcomes[path.length] ?? 'a']
      : draws < breadth.draws
        ? ['a', 'b', 'draw']
        : ['a', 'b'];
  for (const outcome of tries) {
    const now = [...path, outcome];
    // As the controller settles a round: when the bot shows first next, it shows at once.
    const settled = showBotBallNow(
      { ...session, state: recordOutcome(session.state, outcome), recorded: true },
      randomBot,
    );
    const screen = screenOf(settled, true);
    walked.moments += 1;
    const where = `${settled.state.setup.format ?? 'blind'} ${now.join('')}`;
    if (screen.actions.length === 0) {
      walked.deadEnds.push(`${where}: ${screen.phase} with no action`);
      continue;
    }
    if (screen.phase === 'finished') {
      walked.decided.push({ setup: setupWithPicks(settled.state), outcomes: now });
      continue;
    }
    if (screen.actions.includes('play')) {
      walk(resolvePicks(advanceSession(settled), randomBot), walked, now, outcomes, breadth);
    }
    if (screen.actions.includes('pick')) {
      for (const ball of (screen.choice?.options ?? []).slice(0, breadth.picks)) {
        walk(resolvePicks(pickInSession(settled, ball), randomBot), walked, now, outcomes, breadth);
      }
    }
  }
}

describe('no dead ends in a series', () => {
  for (const format of FORMATS) {
    it(`${format}: every moment offers a way on, live and replayed from its link`, () => {
      const live: Walked = { moments: 0, decided: [], deadEnds: [] };
      for (const b of LINEUPS) {
        const start = resolvePicks(beginSession(setupOf(format, b)), randomBot);
        // Reveal's and Showdown's round-1 pick is made on the setup screen before the series
        // starts: every pick is walked.
        const answers = start.current === undefined ? screenOf(start, false).choice : undefined;
        if (answers === undefined) walk(start, live, []);
        for (const ball of answers?.options ?? []) {
          walk(resolvePicks(pickInSession(start, ball), randomBot), live, []);
        }
      }
      expect(live.deadEnds).toStrictEqual([]);
      expect(live.decided.length).toBeGreaterThan(0);

      const replayed: Walked = { moments: 0, decided: [], deadEnds: [] };
      for (const { setup, outcomes } of live.decided) {
        walk(resolvePicks(beginSession(setup, true), randomBot), replayed, [], outcomes);
      }
      expect(replayed.deadEnds).toStrictEqual([]);
      expect(replayed.decided).toHaveLength(live.decided.length);
    });
  }
});

describe('no dead ends in a Best of 5 (ADR 0048)', () => {
  const five = (format: (typeof FORMATS)[number]): SeriesSetup => ({
    ...setupOf(format, ['thorns', 'speedster', 'frost', 'ghost', 'quake']),
    a: ['brawler', 'archer', 'magnet', 'storm', 'venom'],
    bestOf: 5,
  });
  const breadth: Breadth = { draws: 1, picks: 2 };
  for (const format of FORMATS) {
    it(`${format}: every moment offers a way on, live and replayed from its link`, () => {
      const live: Walked = { moments: 0, decided: [], deadEnds: [] };
      const start = resolvePicks(beginSession(five(format)), randomBot);
      const answers = start.current === undefined ? screenOf(start, false).choice : undefined;
      if (answers === undefined) walk(start, live, [], undefined, breadth);
      for (const ball of (answers?.options ?? []).slice(0, breadth.picks)) {
        walk(resolvePicks(pickInSession(start, ball), randomBot), live, [], undefined, breadth);
      }
      expect(live.deadEnds).toStrictEqual([]);
      // Series that went the distance, and ones over at 3-0.
      const rounds = live.decided.map(
        ({ outcomes }) => outcomes.filter((outcome) => outcome !== 'draw').length,
      );
      expect(Math.max(...rounds)).toBe(5);
      expect(Math.min(...rounds)).toBe(3);

      const replayed: Walked = { moments: 0, decided: [], deadEnds: [] };
      for (const { setup, outcomes } of live.decided) {
        walk(resolvePicks(beginSession(setup, true), randomBot), replayed, [], outcomes, breadth);
      }
      expect(replayed.deadEnds).toStrictEqual([]);
      expect(replayed.decided).toHaveLength(live.decided.length);
    });
  }
});

describe('no dead ends in a drafted series (ADR 0095)', () => {
  // Six balls each for a Best of 5: every round is a pick, the last one too.
  const drafted = (format: 'reveal' | 'showdown'): SeriesSetup => ({
    ...setupOf(format, ['thorns', 'speedster', 'frost', 'ghost', 'quake', 'hunter']),
    a: ['brawler', 'archer', 'magnet', 'storm', 'venom', 'vampire'],
    bestOf: 5,
    lineup: 'draft',
    draftSize: 6,
  });
  const breadth: Breadth = { draws: 1, picks: 2 };
  for (const format of ['reveal', 'showdown'] as const) {
    it(`${format}: every moment offers a way on, live and replayed from its link`, () => {
      const live: Walked = { moments: 0, decided: [], deadEnds: [] };
      const start = resolvePicks(beginSession(drafted(format)), randomBot);
      const answers = start.current === undefined ? screenOf(start, false).choice : undefined;
      for (const ball of (answers?.options ?? []).slice(0, breadth.picks)) {
        walk(resolvePicks(pickInSession(start, ball), randomBot), live, [], undefined, breadth);
      }
      expect(live.deadEnds).toStrictEqual([]);
      const rounds = live.decided.map(
        ({ outcomes }) => outcomes.filter((outcome) => outcome !== 'draw').length,
      );
      expect(Math.max(...rounds)).toBe(5);
      const replayed: Walked = { moments: 0, decided: [], deadEnds: [] };
      for (const { setup, outcomes } of live.decided) {
        walk(resolvePicks(beginSession(setup, true), randomBot), replayed, [], outcomes, breadth);
      }
      expect(replayed.deadEnds).toStrictEqual([]);
      expect(replayed.decided).toHaveLength(live.decided.length);
    });
  }
});

describe('no dead ends in the guided first series (ADR 0090)', () => {
  it('offers a way on at every moment, from the bot’s first shown ball to the result', () => {
    guided = true;
    try {
      const roster = BALLS.map((ball) => ball.id);
      const seed = firstSeriesSeed(11, STARTER_TRIO, roster, BALL_LOOKUP);
      const setup: SeriesSetup = {
        ...setupOf(
          FIRST_SERIES.format,
          easyBot.pickLineup(
            seed,
            BALLS.map((ball) => ball.id),
            3,
          ),
        ),
        seed,
        opponent: { kind: 'bot', bot: FIRST_SERIES.level, lineupSeed: seed },
      };
      const start = resolvePicks(beginSession(setup), randomBot);
      // The bot shows first: round 1 opens on the player's answer.
      const answers = screenOf(start, false).choice;
      expect(answers?.kind).toBe('answer');
      const live: Walked = { moments: 0, decided: [], deadEnds: [] };
      for (const ball of answers?.options ?? []) {
        walk(resolvePicks(pickInSession(start, ball), randomBot), live, []);
      }
      expect(live.deadEnds).toStrictEqual([]);
      expect(live.decided.length).toBeGreaterThan(0);
    } finally {
      guided = false;
    }
  });
});
