// Flight mode mid-draft (the owner's two-device check, automated, now on the live draft of ADR 0095
// phase 2): two phones on one draft; on the friend's turn their phone goes offline and takes a
// ball. It says it is offline, with Try again, never a blank screen or a spinner without end; the
// other phone still sees nothing taken. Back online, Try again takes it once: the other phone sees
// the ball, the friend's draft comes back, and the match both enter has that ball on the friend's
// side, nothing lost or sent twice. No refresh anywhere. Chromium, against `netlify dev`.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { SeriesView } from '../api/series.ts';
import { draftTogether, draftTurnOf, takeOne } from './draft-online-support.ts';
import { agreed, closePhones, openPhones, panelOf, phone, type Phones } from './live-support.ts';

const BASE = process.env['ONLINE_BASE_URL'] ?? 'http://localhost:8888';
const BALL = 'spartan';

describe('a phone that goes offline mid-draft', () => {
  let phones: Phones;
  beforeAll(async () => {
    phones = await openPhones(BASE, process.env['ONLINE_ENGINE']);
  });
  afterAll(async () => {
    await closePhones(phones);
  });

  it(
    'says it is offline, and takes its pick once when back, nothing lost',
    { timeout: 180_000 },
    async () => {
      const sender = await phone(phones);
      const friend = await phone(phones);
      await agreed(BASE, sender, friend);
      const start = new URL(friend.url()).searchParams.get('start');
      const step = (page: typeof friend) => page.locator('#online-lineup .draft-step:visible');
      await step(friend).waitFor();
      // The sender takes their first pick if the toss gave it to them (once the coin has landed and
      // been read): then it is the friend's.
      await step(sender).locator('.draft-turn:is([data-turn="a"], [data-turn="b"])').waitFor();
      if ((await draftTurnOf(sender)) === 'a') await takeOne(sender, ['storm']);
      await step(friend).locator('.draft-turn[data-turn="a"]').waitFor({ timeout: 10_000 });
      // Every pick the server answered (an offline tap never gets an answer).
      const picks: number[] = [];
      friend.on('response', (response) => {
        const request = response.request();
        if (request.method() === 'POST' && (request.postData() ?? '').includes('"pick"')) {
          picks.push(response.status());
        }
      });

      await friend.context().setOffline(true);
      await takeOne(friend, [BALL]);
      await friend.getByRole('heading', { name: 'You’re offline' }).waitFor({ timeout: 10_000 });
      // No refresh: the same page, the same draft's address; the sender sees nothing taken.
      expect(new URL(friend.url()).searchParams.get('start')).toBe(start);
      expect(
        await step(sender)
          .locator(`.ball-grid button[data-ball-id="${BALL}"]`)
          .getAttribute('aria-disabled'),
      ).not.toBe('true');

      await friend.context().setOffline(false);
      await friend.getByRole('button', { name: 'Try again' }).click();
      await step(sender)
        .locator('.draft-tray[data-side="b"] .draft-slot[aria-label="Spartan"]')
        .waitFor({ timeout: 10_000 });
      await step(friend)
        .locator('.draft-tray[data-side="a"] .draft-slot[aria-label="Spartan"]')
        .waitFor({ timeout: 10_000 });

      await draftTogether([{ page: sender }, { page: friend }]);
      await panelOf(friend).waitFor();
      const id = new URL(friend.url()).searchParams.get('online') ?? '';
      const seen = (await friend.evaluate(
        (path) => fetch(path).then((answer) => answer.json()),
        `/api/v1/series/${id}`,
      )) as SeriesView;
      expect(seen.lineups[seen.you] ?? []).toContain(BALL);
      // The offline tap never left the phone; Try again's pick, and the later ones, each once.
      expect(picks.every((status) => status === 200)).toBe(true);
      expect(phones.errors).toStrictEqual([]);
    },
  );
});
