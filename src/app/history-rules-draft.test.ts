// Back through a draft (ADR 0095): Play opens it in one move, the finished draft's round 1 takes
// its entry, so one Back from any round returns to where the draft was opened from.
import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { fakeWindow } from './fake-history.ts';
import { screenKeyOf } from './history-rules.ts';
import { FIRST_PLAY, writeBotSetupParams, writePlayParams } from './modes.ts';
import { createNavigation } from './navigation.ts';
import { parseRoute } from './route.ts';
import { writeSeriesModeParams } from './series-url.ts';

function app() {
  const history = fakeWindow('https://ballbattle.test/');
  const navigation = createNavigation(history.win, (url) =>
    screenKeyOf(parseRoute(url.searchParams, BALL_LOOKUP, false)),
  );
  return {
    navigation,
    back: () => {
      history.win.history.back();
    },
    at: () => new URL(history.href()).search,
    entries: history.entries,
  };
}

describe('Back through a draft (ADR 0095)', () => {
  it('puts the draft on a screen key of its own', () => {
    const key = (search: string) =>
      screenKeyOf(
        parseRoute(new URL(`https://ballbattle.test/${search}`).searchParams, BALL_LOOKUP, false),
      );
    expect(key('?mode=bo5&fmt=reveal&step=draft')).toBe('series-draft');
  });

  it('goes Play, the draft, round 1 in its place, its rounds; one Back from them returns home', () => {
    const { navigation, back, at, entries } = app();
    navigation.go((url) => {
      writePlayParams(url, FIRST_PLAY);
    });
    expect(at()).toBe('?mode=bo5&fmt=reveal&step=draft');
    // The finished draft's round 1 takes the draft's entry (series-setup.ts).
    navigation.replace((url) => {
      writeSeriesModeParams(url, 'reveal', 'answer', 5);
    });
    navigation.go((url) => {
      writeSeriesModeParams(url, 'reveal', 'play', 5);
    });
    expect(at()).toBe('?mode=bo5&fmt=reveal&step=play');
    expect(entries.length).toBe(2);
    back();
    expect(at()).toBe('');
  });

  it('goes from the vs Bot setup to the draft one step in, and Back finds the setup', () => {
    const { navigation, back, at } = app();
    navigation.go((url) => {
      writeBotSetupParams(url, 'showdown', 5);
    });
    navigation.go((url) => {
      writeSeriesModeParams(url, 'showdown', 'draft', 5);
    });
    expect(at()).toBe('?mode=bo5&fmt=showdown&step=draft');
    back();
    expect(at()).toBe('?mode=bo5&fmt=showdown');
  });
});
