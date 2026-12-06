// The real page in a real browser (`pnpm test:browsers`): the Best of 3 result screen's three
// actions, at desktop width (the browsers-wide project, 1280 x 800, where the arena stays beside the
// result and no resize redraws it) with real clicks. Before the fix, Rematch after a Reveal series did
// nothing visible: the rematch opens on a pick, so no new match reached the arena, and the
// scoreboard only redrew on the arena's frames, which had stopped once the last round was still.
// The address changed and the health bars and speed came back under the old result.
import { describe, expect, it } from 'vitest';
import { page as browserPage } from 'vitest/browser';
import page from '../../index.html?raw';
import { writeSeriesParams } from '../app/series-url.ts';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { randomBot } from '../sim/bot.ts';
import { RULESET_VERSION } from '../sim/ruleset.ts';
import { setupWithPicks } from '../sim/series.ts';
import { playLikeTheGame } from '../sim/test-support.ts';
import { check, linesOf, serious } from './a11y-flow.ts';
import { controlProblems } from './controls-look-flow.ts';
import { button, settle, tossed, until, visible } from './page-support.ts';
import { PICK_ROW } from './pick-support.ts';

const phase = () => document.querySelector<HTMLElement>('#series')?.dataset['phase'];
const score = () => visible('.series-track-points')[0]?.textContent;

/** What the look and axe checks found between rounds and at the result (2026-11-27). */
const found: string[] = [];

/** The button and row system and axe on the series screen as it stands. */
async function checkScreen(where: string): Promise<void> {
  await settle();
  found.push(...controlProblems(where, document.getElementById('stage') ?? document));
  const a11y = await check(where);
  if (serious(a11y).length > 0) found.push(linesOf(serious(a11y)));
}

/** Plays the replayed link to its result: Play round whenever the screen offers it. */
async function playToResult(): Promise<void> {
  for (;;) {
    await until(() => phase() !== 'playing', 60_000, 'the round to end');
    if (phase() === 'finished') return;
    if (found.length === 0) await checkScreen('a bot series between rounds');
    await browserPage.getByRole('button', { name: /^(Play round|↻ Replay round)/ }).click();
    await until(() => phase() === 'playing', 5_000, 'the next round to start');
  }
}

/** Opens a link inside the page, as a Back or Forward to it would. */
async function open(search: string): Promise<void> {
  const entry: unknown = history.state;
  history.pushState(entry, '', `${location.pathname}${search}`);
  window.dispatchEvent(new PopStateEvent('popstate', { state: entry }));
  await settle();
}

describe('the Best of 3 result screen', () => {
  it('Copy link, Rematch, Change balls and Home each do what they say', async () => {
    // Seed 15: a short Reveal series the bot wins 2-0, the bot showing first in round 1.
    const seed = 15;
    const decided = setupWithPicks(
      playLikeTheGame(
        {
          ruleset: RULESET_VERSION,
          seed,
          a: ['archer', 'ghost', 'speedster'],
          b: randomBot.pickLineup(seed, [...BALL_LOOKUP.keys()]),
          opponent: { kind: 'bot', bot: randomBot.id, lineupSeed: seed },
          format: 'reveal',
        },
        BALL_LOOKUP,
      ),
    );
    const params = new URLSearchParams();
    writeSeriesParams(params, decided);
    const link = `?${params.toString()}`;

    window.localStorage.setItem('ballbattle.speed', '2');
    const body = new DOMParser().parseFromString(page, 'text/html').body;
    document.body.replaceChildren(...body.children);
    const start = new URL(location.href);
    start.search = link;
    history.replaceState(null, '', start);
    await import('../main.ts');
    // The series' screens are a chunk of their own (series-lazy.ts): once they show the link's round.
    await settle();
    await playToResult();
    // The result screen keeps the button and row system and has no serious axe finding.
    await checkScreen('a bot series’ result');
    expect(found).toStrictEqual([]);

    // The result: no health bars or speed under it.
    expect(visible('.hud-ball-name')).toHaveLength(0);
    expect(visible('#hud-speed button')).toHaveLength(0);

    // Copy link: the decided series' link.
    let copied = '';
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (text: string) => {
          copied = text;
          return Promise.resolve();
        },
      },
    });
    await browserPage.getByRole('button', { name: /^Copy link/ }).click();
    await settle();
    expect(copied).toBe(location.href);
    expect(new URL(copied).searchParams.get('picks')).toBe(decided.picks?.join(','));
    expect(button('Link copied')).toBeDefined();

    // Rematch: round 1 of a new series, on screen at once, with the toss (ADR 0061).
    await browserPage.getByRole('button', { name: 'Rematch' }).click();
    await settle();
    expect(phase()).not.toBe('finished');
    expect(visible('#series .coin-toss')).toHaveLength(1);
    await tossed();
    expect(score()).toBe('0 – 0');
    expect(visible('.series-result')).toHaveLength(0);
    if (phase() === 'between') {
      expect(visible('#series .series-banner')[0]?.textContent).toMatch(
        /Coin toss: (you show|the bot shows) first\./,
      );
      expect(visible(`#series ${PICK_ROW}`).length).toBeGreaterThan(0);
      await browserPage
        .getByRole('button', { name: /^(Play|Show) / })
        .first()
        .click();
      await settle();
    }
    expect(phase()).toBe('playing');
    expect(visible('.hud-ball-name')).toHaveLength(2);

    // Change balls (ADR 0081): back to the lineup, with this series' lineup and format kept.
    await open(link);
    await playToResult();
    expect(
      visible('#series .hud-actions button').map(
        (node) => node.getAttribute('aria-label') ?? node.textContent.trim(),
      ),
    ).toStrictEqual(['Rematch', 'Change balls', 'Home']);
    await browserPage.getByRole('button', { name: 'Change balls' }).click();
    // Change balls may go Back to the lineup entry (history-rules.ts), which lands when the browser
    // gets to it, not within a fixed time.
    await until(
      () => new URL(location.href).searchParams.get('step') === 'lineup',
      15_000,
      'the lineup step',
      false,
    );
    await settle();
    const url = new URL(location.href).searchParams;
    expect(url.get('step')).toBe('lineup');
    expect(url.get('fmt')).toBe('reveal');
    expect(visible('.lineup-tray-name').map((name) => name.textContent)).toStrictEqual([
      'Archer',
      'Ghost',
      'Speedster',
    ]);

    // Home: the Play tab, with nothing held (the series is decided).
    await open(link);
    await playToResult();
    button('Home').click();
    await until(() => location.search === '', 5_000, 'the Play tab', false);
    expect(visible('.home-play-label')[0]?.textContent).toBe('Play');
  }, 180_000);

  it('says Upset! on a round and a series the less favoured side won (ADR 0024 addendum)', async () => {
    // Seed 28 (ruleset 27; 9 until 26, 43 until 24): the player's Archer is favoured against the
    // bot's Inferno and loses round 1; round 2 (Ghost against Scorpion) is even and the bot wins it,
    // so the bot takes a series the player's picks were favoured in.
    const seed = 28;
    const decided = setupWithPicks(
      playLikeTheGame(
        {
          ruleset: RULESET_VERSION,
          seed,
          a: ['archer', 'ghost', 'speedster'],
          b: randomBot.pickLineup(seed, [...BALL_LOOKUP.keys()]),
          opponent: { kind: 'bot', bot: randomBot.id, lineupSeed: seed },
          format: 'reveal',
        },
        BALL_LOOKUP,
      ),
    );
    const params = new URLSearchParams();
    writeSeriesParams(params, decided);
    await open(`?${params.toString()}`);
    await until(() => phase() === 'between', 60_000, 'round 1 to end');
    await until(() => visible('.match-story-flag').length > 0, 10_000, 'round 1’s story');
    expect(visible('.match-story-flag')[0]?.textContent.trim()).toBe('Upset!');
    expect(visible('.match-story-label')[0]?.textContent).toBe('Round 1: ');
    await playToResult();
    // The series: Upset! over the sticker, and the line for picks that were right.
    expect(visible('.series-result .sticker-small').map((node) => node.textContent)).toStrictEqual([
      'Upset!',
      'You 0–2',
    ]);
    expect(visible('.series-result-line')[0]?.textContent).toBe(
      'Your picks were right. Unlucky this time.',
    );
    // Round 2 was even: its story names no upset.
    await until(
      () => visible('.match-story-label')[0]?.textContent === 'Round 2: ',
      10_000,
      'round 2’s story',
    );
    expect(visible('.match-story-flag')).toHaveLength(0);
  }, 120_000);
});
