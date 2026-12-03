// Setting up a series against the bot (ADR 0017, 0019, 0021, 0029, 0035, 0055), one job per screen:
// the vs Bot setup (length, format, the bot's level), the lineup and, in Reveal and Showdown, round 1 with both lineups shown:
// Reveal's coin toss and the player's first pick (an answer to the bot's shown ball, or the ball
// they show first), or Showdown's opener, picked while the bot picks its own. The setup and the lineup are
// history entries (`?mode=bo3&step=...`), so Back walks back through them; each choice on the setup
// rewrites its own entry, so Back from the lineup finds the setup as it was left; the answer is part of the
// series' one entry, which starting the series replaces (ADR 0025). The bot's lineup lives here and in
// the device's storage (so a reload keeps round 1's pick where it was, ADR 0042) until the series
// starts: it is never written to the URL before the series is decided.
import { loadBotLevel, saveBotLevel } from '../app/bot-level.ts';
import { bestAnswer, FIRST_SERIES } from '../app/first-series-setup.ts';
import { firstSeriesSeedSliced } from '../app/first-series-seed.ts';
import { drafts, loadPlaySetup, savePlaySetup, SETUP_FORMATS } from '../app/modes.ts';
import { isHeldDraft, type DraftSession } from '../app/draft-session.ts';
import type { LineupKind } from '../sim/draft.ts';
import { createDraftFlow } from './series-draft.ts';
import { createSetupGuide } from './setup-guide.ts';
import { loadSetup, saveSetup } from '../app/series-save.ts';
import { generateSeed } from '../app/fresh-seed.ts';
import { beginSession, botOf, botOpponent, resolvePicks } from '../app/series-session.ts';
import { writeSeriesModeParams, type SeriesLink } from '../app/series-url.ts';
import { botFor, DEFAULT_BOT } from '../sim/bot.ts';
import { indexDefinitions } from '../sim/definitions.ts';
import type { Lineup } from '../sim/series.ts';
import { RULESET_VERSION } from '../sim/ruleset.ts';
import {
  bestOfOf,
  DEFAULT_BEST_OF,
  formatOf,
  type BestOf,
  type Format,
  type SeriesSetup,
  type SeriesState,
} from '../sim/series.ts';
import type { BallDefinition } from '../sim/types.ts';
import type { BallInfoLink } from '../ui/balls/ball-link.ts';
import type { Draft } from '../ui/lineup-draft.ts';
import { createLineupStep } from '../ui/series/lineup-step.ts';
import { createAnswerStep } from '../ui/series/answer-step.ts';
import { createResumeCard } from '../ui/series/resume-card.ts';
import { createRulesStep } from '../ui/series/rules-step.ts';
import { browserStorage as storage } from '../app/storage.ts';

export type SetupStep = 'rules' | 'lineup' | 'draft' | 'answer';

export interface SeriesSetupHost {
  /** Moves to another step by the Back rules (a new entry here; the step is opened by the caller). */
  move(write: (params: URLSearchParams) => void): void;
  replace(write: (params: URLSearchParams) => void): void;
  /** In-app Back: the previous screen, or `toParent` when the visitor arrived here from a link. */
  back(toParent: () => void): void;
  /** Leaves the setup for home (the setup's Back, arriving from a link). */
  exit(): void;
  /**
   * The setup is complete: play the series (Reveal and Showdown: with the player's round-1 pick).
   * `coached`: set up under a first-time coach, so a tutorial (tutorial-pace.ts).
   */
  start(setup: SeriesSetup, firstPick?: string, coached?: boolean): void;
  /** An undecided series left with Back, which the rules and lineup offer to resume. */
  held(): SeriesState | undefined;
  /** Carries on with the held series. */
  resume(): void;
  /** The chosen ball's manual page, from the lineup and the draft (Back returns to them). */
  readonly ballLink: BallInfoLink;
}

export interface SeriesSetupFlow {
  setVisible(visible: boolean): void;
  /** Shows a step, prefilled from the link where it has something (a format, the lineup). */
  show(step: SetupStep, link: SeriesLink): void;
  /** After a series: its lineup and format, for when the player sets up the next one. */
  keep(setup: SeriesSetup): void;
  /** A draft left under way (`isHeldDraft`), which home offers to resume (feedback 1, 3A). */
  heldDraft(): DraftSession | undefined;
  /** Forgets the held draft: home's New series, as it forgets a held series. */
  forgetDraft(): void;
}

export function createSeriesSetup(
  root: HTMLElement,
  balls: readonly BallDefinition[],
  host: SeriesSetupHost,
): SeriesSetupFlow {
  const ballIds = balls.map((ball) => ball.id);
  const lookup = indexDefinitions(balls);
  let format: Format = 'blind';
  /** The series length the URL names (ADR 0048): Best of 3 unless it says `mode=bo5`. */
  let bestOf: BestOf = DEFAULT_BEST_OF;
  /** The bot's level, as last chosen on this device. */
  let level = loadBotLevel(storage);
  /** How Play's lineups are picked (ADR 0095), as last chosen on this device. */
  let picking: LineupKind = loadPlaySetup(storage).picking;
  // The tray and the revealed series as they were before a reload (ADR 0042).
  const saved = loadSetup(storage, lookup);
  let draft: Draft = saved.draft;
  /** Reveal and Showdown: the series about to start, while the player makes round 1's pick. */
  let revealed: SeriesSetup | undefined = saved.revealed;
  /** A draft under way (ADR 0095), kept until its series starts. */
  let drafting: DraftSession | undefined = saved.drafting;
  /** The revealed series was drafted under the first draft's coach (tutorial-pace.ts). */
  let drafted = false;

  const guide = createSetupGuide(ballIds, lookup, () => ({ format, bestOf }));
  /** Counts the steps opened, so a search that outlives its lineup starts nothing. */
  let openings = 0;

  /** Keeps the tray and the revealed series on the device, as they are now. */
  function remember(): void {
    saveSetup(storage, {
      draft,
      ...(revealed === undefined ? {} : { revealed }),
      ...(drafting === undefined ? {} : { drafting }),
    });
  }

  const to = (step: SetupStep) => (params: URLSearchParams) => {
    writeSeriesModeParams(params, format, step === 'rules' ? undefined : step, bestOf);
  };

  /** Remembers the level chosen on the lineup step (ADR 0035, 0046): Play plays it next. */
  function chooseLevel(chosen: string): void {
    level = chosen;
    saveBotLevel(storage, chosen);
  }

  const rules = createRulesStep(
    { title: 'vs Bot', formats: SETUP_FORMATS.bot, levels: true, picking: true },
    {
      onBack: () => {
        host.back(() => {
          host.exit();
        });
      },
      // Each choice rewrites this entry, so Back from the lineup finds the setup as it was left.
      onChange: (chosen) => {
        ({ format, bestOf, level } = chosen);
        picking = chosen.picking ?? picking;
        host.replace(to('rules'));
      },
      // Going on to the draft or the lineup makes this setup Play's (ADR 0055).
      onNext: (chosen) => {
        ({ format, bestOf, level } = chosen);
        picking = chosen.picking ?? picking;
        savePlaySetup(storage, { ...chosen, picking });
        const next = drafts({ format, picking }) ? 'draft' : 'lineup';
        host.move(to(next));
        open(next);
      },
    },
  );

  const lineup = createLineupStep(balls, {
    onBack: () => {
      draft = lineup.draft();
      // Back to the screen it came from: home from Play, the setup from the setup (ADR 0055).
      // Arriving from a link, the setup that leads to it, on the link's choices.
      host.back(() => {
        host.replace(to('rules'));
        open('rules');
      });
    },
    onLevel: chooseLevel,
    ballLink: host.ballLink,
    onChange: (tray) => {
      draft = tray;
      remember();
    },
    onDone: (own) => {
      draft = own;
      // The first series' seed is chosen for this lineup (ADR 0090 addendum "Tuned to teach"):
      // searched between frames, the button busy meanwhile; a seed, never a rule.
      if (!guide.guided()) {
        startWith(own, generateSeed(), level);
        return undefined;
      }
      const opened = openings;
      const pause = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0));
      return firstSeriesSeedSliced(
        generateSeed(),
        own,
        ballIds,
        lookup,
        () => performance.now(),
        pause,
      ).then((seed) => {
        // Left meanwhile (Back, a link): the lineup is no longer what starts.
        if (opened !== openings) return;
        startWith(own, seed, FIRST_SERIES.level);
      });
    },
  });

  /** The bot picks from the series seed, so the setup (and the link) fully decides the series. */
  function startWith(own: Lineup, seed: number, against: string): void {
    // Blind has no choices for a bot to make, so every level plays it alike: the default.
    const opponent = botOpponent(format === 'blind' ? DEFAULT_BOT.id : against, seed);
    const setup: SeriesSetup = {
      ruleset: RULESET_VERSION,
      seed,
      a: own,
      b: botFor(opponent).pickLineup(seed, ballIds, bestOf),
      opponent,
      ...(format === 'blind' ? {} : { format }),
      // Best of 3 writes no length, as every series before ADR 0048.
      ...(bestOf === DEFAULT_BEST_OF ? {} : { bestOf }),
    };
    if (format !== 'blind') {
      revealed = setup;
      drafted = false;
      remember();
      host.move(to('answer'));
      open('answer');
      return;
    }
    remember();
    host.start(setup, undefined, guide.taught('blind'));
  }

  const answer = createAnswerStep(lookup, {
    onBack: () => {
      host.back(() => {
        host.replace(to('lineup'));
        open('lineup');
      });
    },
    onAnswer: (ball) => {
      if (revealed === undefined) return;
      const series = revealed;
      // Started, the series is saved as a series: the answer step can't be reopened (ADR 0025).
      revealed = undefined;
      remember();
      // Set up under a first-time coach (this format's, or the first draft's): a tutorial.
      const coached = guide.taught(formatOf(series)) || drafted;
      drafted = false;
      host.start(series, ball, coached);
    },
  });

  const draftFlow = createDraftFlow(balls, {
    ballLink: host.ballLink,
    save: (session) => {
      drafting = session;
      remember();
    },
    back: () => {
      host.back(() => {
        host.replace(to('rules'));
        open('rules');
      });
    },
    // The drafted series' round 1 takes the draft's entry: Back from it leaves the setup.
    done: (setup, coached) => {
      revealed = setup;
      drafted = coached;
      remember();
      host.replace(to('answer'));
      open('answer');
    },
    level: chooseLevel,
  });

  const steps: Readonly<Record<SetupStep, HTMLElement>> = {
    rules: rules.element,
    lineup: lineup.element,
    draft: draftFlow.element,
    answer: answer.element,
  };
  root.replaceChildren(...Object.values(steps));
  root.classList.add('series-setup');

  const resume = createResumeCard(() => {
    host.resume();
  });

  function open(step: SetupStep): void {
    openings++;
    // The screen's accessible name says its length (ADR 0048); index.html's is Best of 3's.
    root.setAttribute('aria-label', `Best of ${String(bestOf)} setup`);
    for (const [name, section] of Object.entries(steps)) section.hidden = name !== step;
    // Under the step's header: the rules and the lineup offer a held series back.
    steps[step].firstElementChild?.after(resume.element);
    resume.show(step === 'answer' ? undefined : host.held());
    if (step !== 'draft') draftFlow.pause();
    if (step === 'rules') {
      revealed = undefined;
      remember();
      rules.open({ format, level, bestOf, picking });
    } else if (step === 'draft' && format !== 'blind') {
      revealed = undefined;
      // The level as stored: What to play may have changed it since this page loaded.
      level = loadBotLevel(storage);
      draftFlow.open(format, bestOf, level, drafting);
    } else if (step === 'lineup') {
      revealed = undefined;
      remember();
      lineup.open(format, draft, guide.guided() ? FIRST_SERIES.level : level, bestOf);
      lineup.guide(guide.lineup());
    } else if (revealed !== undefined) {
      // The series as it starts: the toss, and the bot's shown ball when it won it. The same seeded
      // choices the series makes when it starts, so what is shown here is what plays.
      const state = resolvePicks(beginSession(revealed), botOf(revealed)).state;
      const shown = guide.shownFirst(state);
      const best = shown === undefined ? undefined : bestAnswer(state.setup.a, shown);
      answer.open(state, guide.answer(state), best);
    }
  }

  return {
    setVisible(visible) {
      root.hidden = !visible;
    },
    show(step, link) {
      // The URL names the format (none is Blind), whatever was on screen before.
      format = link.format ?? 'blind';
      bestOf = link.bestOf ?? DEFAULT_BEST_OF;
      if (link.lineup !== undefined) draft = link.lineup;
      // The bot's revealed lineup isn't in the URL but on the device: without it (or with a series
      // in another format than the URL names) round 1's pick goes back to the lineup.
      const other =
        revealed === undefined || formatOf(revealed) !== format || bestOfOf(revealed) !== bestOf;
      if ((step === 'answer' && other) || (step === 'draft' && format === 'blind')) {
        // Round 1 lost on a reload goes back to where its lineups are made (ADR 0095).
        const back = step === 'answer' && drafts({ format, picking }) ? 'draft' : 'lineup';
        host.replace(to(back));
        open(back);
        return;
      }
      open(step);
    },
    keep(setup) {
      draft = setup.a;
      format = setup.format ?? 'blind';
      bestOf = bestOfOf(setup);
      remember();
    },
    heldDraft: () => (drafting !== undefined && isHeldDraft(drafting) ? drafting : undefined),
    forgetDraft() {
      drafting = undefined;
      remember();
    },
  };
}
