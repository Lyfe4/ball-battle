// This device's first-series state (first-series.ts), one for the page: home, the series setup and
// the series read and change the same answer, as they share the browser's storage. A device with
// the player hint and no state of its own waits for `/me` (ADR 0102): the online code settles it,
// or its stand-in when that code can't load, or `onlineFor` in a build without online play. It
// names no build switch itself: the flows import it before they choose a build.
import { hasPlayerHint } from '../api/session.ts';
import { createFirstSeries } from './first-series.ts';
import { browserStorage } from './storage.ts';

export const firstSeries = createFirstSeries(
  browserStorage,
  () => typeof document !== 'undefined' && hasPlayerHint(document.cookie),
);
