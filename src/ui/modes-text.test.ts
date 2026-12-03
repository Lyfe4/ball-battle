import { describe, expect, it } from 'vitest';
import { TURNS_BUILD } from '../app/turns-build.ts';
import { BOT_LEVELS } from '../sim/bot.ts';
import { RULESET_VERSION } from '../sim/ruleset.ts';
import { BEST_OF, FORMATS, recordOutcome, startSeries, type Outcome } from '../sim/series.ts';
import {
  boxRules,
  boxSpoken,
  boxWho,
  FORMAT_HINTS,
  heldWords,
  friendPlaySpoken,
  howChoices,
  SHEET_WORDS,
  lengthChoiceOf,
  levelLine,
  OPPONENT_CARDS,
  PLAY_LABEL,
  playLine,
  playSpoken,
  RESUME_PLAY,
  resumeLine,
  resumeSpoken,
  setupLine,
} from './modes-text.ts';
import { FORMAT_LINES } from './series-text.ts';
import { beginDraft } from '../app/draft-session.ts';

describe('the words for the ways to play (ADR 0046, 0055)', () => {
  it('says what home’s Play starts, in words, not only “Play”', () => {
    expect(PLAY_LABEL).toBe('Play');
    expect(playLine({ format: 'reveal', bestOf: 3, level: 'normal', picking: 'blind' })).toBe(
      'Best of 3 · Reveal · vs Normal bot',
    );
    expect(playLine({ format: 'reveal', bestOf: 5, level: 'hard', picking: 'blind' })).toBe(
      'Best of 5 · Reveal · vs Hard bot',
    );
    expect(playSpoken({ format: 'showdown', bestOf: 5, level: 'easy', picking: 'blind' })).toBe(
      'Play Best of 5, Showdown, against the Easy bot',
    );
  });

  it('names no level for Blind, where the bot makes no choices', () => {
    expect(playLine({ format: 'blind', bestOf: 3, level: 'hard', picking: 'blind' })).toBe(
      'Best of 3 · Blind · vs bot',
    );
    expect(playSpoken({ format: 'blind', bestOf: 3, level: 'hard', picking: 'blind' })).toBe(
      'Play Best of 3, Blind, against the bot',
    );
  });

  it('names each opponent by its title alone: the title says who it plays', () => {
    expect(OPPONENT_CARDS).toEqual({ bot: { name: 'vs Bot' }, friend: { name: 'vs Friend' } });
  });

  it('says in the box exactly what Play starts (ADR 0081, Option B)', () => {
    const bot = { format: 'reveal', bestOf: 5, level: 'normal', picking: 'blind' } as const;
    const friend = { format: 'reveal', bestOf: 3, turns: false } as const;
    const vsBot = { opponent: 'bot', bot, friend } as const;
    expect(boxWho(vsBot)).toBe('vs Normal bot');
    expect(boxRules(vsBot)).toBe('Best of 5 · Reveal');
    expect(boxSpoken(vsBot)).toBe('vs Normal bot, Best of 5 · Reveal: what to play');
    // Blind has no level to name.
    const blind = { ...vsBot, bot: { ...bot, format: 'blind' } } as const;
    expect(boxWho(blind)).toBe('vs Bot');
    expect(boxRules(blind)).toBe('Best of 5 · Blind');
    const vsFriend = { opponent: 'friend', bot, friend } as const;
    expect(boxWho(vsFriend)).toBe('vs Friend');
    expect(boxRules(vsFriend)).toBe('Live · Best of 3 · Reveal');
    expect(boxSpoken(vsFriend)).toBe('vs Friend, Live · Best of 3 · Reveal: what to play');
    expect(friendPlaySpoken({ format: 'showdown', bestOf: 5, turns: false })).toBe(
      'Play a friend live, Best of 5, Showdown: send them a link',
    );
    // Signed in, Play asks who (ADR 0089 addendum of 2026-11-27); by turns says so, only in a build
    // that plays by turns (a build without it holds none of its words, check-bundle.ts).
    const turns = { opponent: 'friend', bot, friend: { ...friend, turns: true } } as const;
    const how = TURNS_BUILD ? ['By turns', 'by turns'] : ['Live', 'live'];
    expect(boxRules(turns)).toBe(`${how[0] ?? ''} · Best of 3 · Reveal`);
    expect(friendPlaySpoken(turns.friend, true)).toBe(
      `Play a friend ${how[1] ?? ''}, Best of 3, Reveal: choose who`,
    );
    expect(howChoices().map((one) => one.text)).toStrictEqual(
      TURNS_BUILD ? ['Live', 'By turns'] : [],
    );
  });

  it('heads the sheet and its groups, each format with a few words on how it plays', () => {
    expect(SHEET_WORDS).toStrictEqual({
      title: 'What to play',
      against: 'Against',
      length: 'Length',
      format: 'Format',
      how: 'How',
      level: 'Bot',
      picking: 'Picking',
    });
    expect(FORMAT_HINTS).toStrictEqual({
      reveal: 'take turns',
      showdown: 'winner shows',
      blind: 'set order',
    });
  });

  it('describes Blind plainly: set an order, then watch', () => {
    expect(FORMAT_LINES.blind).toBe('Set your order, then watch.');
  });

  it('names the bot’s level as a player reads it', () => {
    expect(BOT_LEVELS.map((bot) => levelLine(bot.id))).toStrictEqual([
      'vs Easy bot',
      'vs Normal bot',
      'vs Hard bot',
    ]);
  });

  it('heads the lineup with what is being set up, since Play skips the setup', () => {
    expect(FORMATS.map((format) => setupLine(format))).toStrictEqual([
      'Best of 3 · Blind',
      'Best of 3 · Reveal',
      'Best of 3 · Showdown',
    ]);
    expect(setupLine('reveal', 5)).toBe('Best of 5 · Reveal');
  });

  it('names each series length and the rule it plays by (ADR 0048)', () => {
    expect(BEST_OF.map(lengthChoiceOf)).toStrictEqual([
      { name: 'Best of 3', rule: '3 balls each · first to 2 wins' },
      { name: 'Best of 5', rule: '5 balls each · first to 3 wins' },
    ]);
  });
});

describe('home’s Resume series (ADR 0046)', () => {
  const blind = startSeries({
    ruleset: RULESET_VERSION,
    opponent: { kind: 'bot', bot: 'normal', lineupSeed: 1 },
    seed: 1,
    a: ['speedster', 'vampire', 'archer'],
    b: ['storm', 'frost', 'quake'],
  });
  const reveal = startSeries({ ...blind.setup, format: 'reveal' });
  const after = (outcomes: readonly Outcome[]) => outcomes.reduce(recordOutcome, blind);

  it('says what is held: the format and the score, the player first', () => {
    expect(RESUME_PLAY.label).toBe('Resume series');
    expect(resumeLine(after(['a']))).toBe('Best of 3 · Blind · You 1–0 Bot');
    expect(resumeLine(after(['b', 'draw']))).toBe('Best of 3 · Blind · You 0–1 Bot');
    expect(resumeLine(reveal)).toBe('Best of 3 · Reveal · You 0–0 Bot');
  });

  it('says it all in words to a screen reader', () => {
    expect(resumeSpoken(after(['a']))).toBe('Resume series: Best of 3, Blind, you 1, bot 0');
  });
});

describe('home’s Resume draft (feedback 1, 3A)', () => {
  it('says a draft under way is waiting, with its rules', () => {
    const session = beginDraft(1, 'hard', 'showdown', 5);
    expect(heldWords({ kind: 'draft', session })).toStrictEqual({
      label: 'Resume draft',
      line: 'Best of 5 · Showdown · Draft · vs Hard bot',
      spoken: 'Resume draft: Best of 5, Showdown, Draft, against the Hard bot',
    });
  });
});
