// Back from a ball's page opened under the lineup or the draft (ADR 0101 addendum): the page is
// a step above the picker, its ‹ › steps replace it, and one Back returns to the picker as left.
import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { fakeWindow } from './fake-history.ts';
import { screenKeyOf } from './history-rules.ts';
import { createNavigation } from './navigation.ts';
import { parseRoute, writeManualParams } from './route.ts';
import { writeSeriesModeParams } from './series-url.ts';

const keyOf = (url: URL) => screenKeyOf(parseRoute(url.searchParams, BALL_LOOKUP, false));

function app() {
  const history = fakeWindow('https://ballbattle.test/');
  const navigation = createNavigation(history.win, keyOf);
  return {
    navigation,
    back: () => {
      history.win.history.back();
    },
    at: () => new URL(history.href()).search,
  };
}

describe('a ball’s page from the picker', () => {
  it.each(['lineup', 'draft'] as const)(
    'opens a ball’s page from the %s, steps through the roster, and one Back returns (ADR 0101)',
    (step) => {
      const { navigation, back, at } = app();
      navigation.go((url) => {
        writeSeriesModeParams(url, 'reveal', step);
      });
      const picking = at();
      // "About the Storm ›" under the tray, then the next ball along with the step bar.
      navigation.go((url) => {
        writeManualParams(url, { ball: 'storm' });
      });
      navigation.go((url) => {
        writeManualParams(url, { ball: 'frost' });
      });
      expect(at()).toBe('?view=manual&ball=frost');
      back();
      expect(at()).toBe(picking);
    },
  );
});
