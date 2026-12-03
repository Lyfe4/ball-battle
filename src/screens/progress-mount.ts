// The player's progress on the page (ADR 0102), online code only: every `/me` answer passes through
// here, so the sync learns the profile's facts from the read the page makes anyway (no call of its
// own), a session that ended without Log out starts the page afresh, and the first series stops
// waiting once the answer is in (or can't come). Writes go at a series' result and as the page is
// hidden or closed.
import type { ProgressResponse } from '../api/progress.ts';
import { callApi, type Fetch } from '../app/api.ts';
import { botPicks } from '../app/bot-picks-device.ts';
import { firstSeries } from '../app/first-series-device.ts';
import { forgetDevice } from '../app/online-device.ts';
import { onProgress } from '../app/progress-moments.ts';
import { BOT_SEATS } from '../ui/series/seats.ts';
import { favouredSideOf } from '../ui/series/upsets.ts';
import { createProgressSync } from '../app/progress-sync.ts';
import { browserStorage } from '../app/storage.ts';
import { tips } from '../app/tips-device.ts';
import type { WhoAmI } from '../app/who-am-i.ts';

/** A request that outlives the page (Fetch's `keepalive`): the write as it closes. */
const keepalive: Fetch = (input, init) => fetch(input, { ...init, keepalive: true });

/** `read` (askMe) with each answer put to use: the who source's read. */
export function mountProgress(read: () => Promise<WhoAmI>): () => Promise<WhoAmI> {
  const sync = createProgressSync({
    holders: [tips, firstSeries],
    bot: botPicks,
    storage: browserStorage,
    send: (body, leaving) =>
      callApi<ProgressResponse>('POST', 'me/progress', body, {}, leaving ? keepalive : undefined),
  });
  onProgress({
    // "Your picks" against the bot: the player is side A (ADR 0102, bot-picks.ts).
    decided: (state) => {
      botPicks.count(state.setup.seed, state.rounds, BOT_SEATS.you, favouredSideOf);
    },
    over: () => {
      void sync.write();
    },
    reset: () => {
      void sync.reset();
    },
  });
  // Hidden is the last moment every engine reports, a tab closed or a phone locked alike (pagehide
  // isn't fired reliably on phones; a page that comes back writes again at its next moment).
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void sync.write(true);
  });

  async function ask(): Promise<WhoAmI> {
    const who = await read();
    // The player's session ended without Log out: forgotten as Log out does, then a fresh page.
    if (who.kind === 'none' && who.ended === true) {
      forgetDevice(browserStorage);
      window.location.reload();
      return who;
    }
    if (who.kind === 'account' || who.kind === 'guest') sync.heard(who.progress);
    // Learnt (or not to be learnt now): the first series decides on the device (ADR 0102).
    firstSeries.settle();
    return who;
  }
  return ask;
}
