// The live draft (ADR 0095 phase 2, after ADR 0080's lineups picked together), two phones end to
// end: a link sent without a lineup, both players on one draft at once, every pick shown on both
// phones as it is made, Back holding the draft, then one series; and a pick left to run out, taken
// at random by the server's clock and shown on both phones, the match playing on. Chromium only,
// against `netlify dev` (`pnpm test:online`). Twice (ADR 0082): by Realtime poke, where the draft
// reads only on pokes and just after each pick's deadline, never a safety read (ADR 0103), and the
// other's pick arrives within seconds; and with the socket blocked, where it reads every second.
import type { Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DRAFT_LEAD_MS, DRAFT_PICK_MS } from '../api/start.ts';
import { FIRST_DRAFT_STEPS } from '../ui/draft-text.ts';
import {
  draftCoachOf,
  draftOutOfView,
  draftTogether,
  draftTurnOf,
  takeOne,
} from './draft-online-support.ts';
import { agreed, closePhones, openPhones, panelOf, phone, type Phones } from './live-support.ts';
import { quietFor, readsBetween, readTimesFrom, socketOf, waitsOver } from './realtime-support.ts';

const BASE = process.env['ONLINE_BASE_URL'] ?? 'http://localhost:8888';
const SOCKETS = [
  { socket: 'by poke', blocked: false },
  { socket: 'with the socket blocked', blocked: true },
] as const;

/** start-lineup.ts's LINEUP_SAFETY_MS (a screen module: not importable here, it needs the DOM). */
const LINEUP_SAFETY_MS = 10_000;

const stepOf = (page: Page) => page.locator('#online-lineup .draft-step:visible');
const trayOf = (page: Page, side: 'a' | 'b') =>
  stepOf(page).locator(`.draft-tray[data-side="${side}"] .draft-slot:not(.draft-slot-empty)`);

describe.each(SOCKETS)('the live draft, $socket', ({ blocked }) => {
  let phones: Phones;
  beforeAll(async () => {
    phones = await openPhones(BASE, process.env['ONLINE_ENGINE'], blocked);
  });
  afterAll(async () => {
    await closePhones(phones);
  });

  it(
    'puts both phones on one draft, every pick on both at once, then one series',
    { timeout: 180_000 },
    async () => {
      const sender = await phone(phones);
      const friend = await phone(phones);
      await agreed(BASE, sender, friend);
      // Each phone's first draft: "How a draft goes" from the coin toss, read before any clock runs,
      // over nothing the player needs (ADR 0095 addendum of 2026-12-06).
      for (const page of [sender, friend]) {
        await stepOf(page).locator('.draft-guide:visible').waitFor();
        expect(await stepOf(page).locator('.draft-pool .coin-toss:visible').count()).toBe(1);
      }
      for (const page of [sender, friend]) {
        await stepOf(page)
          .locator('.draft-turn-text', { hasText: /^(Your pick|.+ picking…)$/ })
          .waitFor();
      }
      const coached = await Promise.all([sender, friend].map((page) => draftCoachOf(page)));
      for (const coach of coached) {
        expect({ ...coach, places: undefined }).toStrictEqual({
          title: FIRST_DRAFT_STEPS.title,
          settled: false,
          covers: [],
          firstRowSeen: true,
          places: undefined,
        });
      }
      // While nothing changes: by poke, no read before the pick's deadline; blocked, one a second.
      await (blocked ? Promise.resolve() : socketOf(friend).waitUp());
      const from = Date.now();
      const waits = [...(await waitsOver(friend, '/api/v1/starts/', 4_000))].sort((a, b) => a - b);
      if (blocked) {
        expect(waits.length, `waits ${waits.join(', ')}`).toBeGreaterThanOrEqual(2);
      } else expect(readsBetween(friend, '/api/v1/starts/', from)).toBeLessThanOrEqual(1);
      // Whoever won the toss picks; the other phone shows the ball in their tray within seconds.
      const first = (await draftTurnOf(sender)) === 'a' ? sender : friend;
      const other = first === sender ? friend : sender;
      await takeOne(first, ['storm']);
      // Its first pick settles the coach in its own room: nothing round it moves.
      await stepOf(first).locator('.draft-guide[data-settled]').waitFor();
      expect((await draftCoachOf(first)).places).toStrictEqual(
        coached[first === sender ? 0 : 1]?.places,
      );
      await trayOf(other, 'b')
        .first()
        .waitFor({ timeout: blocked ? 5_000 : 3_000 });
      expect(await trayOf(other, 'b').first().getAttribute('aria-label')).toBe('Storm');
      // The other phone's pick: a ball chosen shows its mark against the Storm in the strip just
      // above the main action, the clock and the banner in view (2026-12-06).
      await stepOf(other).locator('.ball-grid button[data-ball-id="frost"]').click();
      const strip = stepOf(other).locator('.versus-strip:visible');
      expect(await strip.locator('.versus-strip-ball:not(.versus-strip-empty)').count()).toBe(1);
      expect(await strip.locator('.versus-strip-mark').first().textContent()).toMatch(/^[▲▼=]+$/);
      expect(await draftOutOfView(other)).toStrictEqual([]);
      expect(socketOf(friend).up()).toBe(!blocked);
      // Back holds the draft: home leads back to it, its picks kept.
      await stepOf(other).getByRole('button', { name: 'Back' }).click();
      await other.getByRole('button', { name: /^Back to your draft/ }).click({ timeout: 15_000 });
      await other.waitForURL(/[?&]start=/);
      await trayOf(other, 'b').first().waitFor({ timeout: 5_000 });
      const id = await draftTogether([{ page: sender }, { page: friend }]);
      expect(new URL(friend.url()).searchParams.get('online')).toBe(id);
      await panelOf(friend).waitFor();
      expect(phones.errors).toStrictEqual([]);
    },
  );

  it(
    'takes a pick that runs out at random, shown on both phones, and the match plays on',
    { timeout: 180_000 },
    async () => {
      const sender = await phone(phones);
      const friend = await phone(phones);
      await agreed(BASE, sender, friend);
      await stepOf(sender).waitFor();
      await stepOf(friend).waitFor();
      // By poke, once its arriving reads are over the draft reads next just after the pick's
      // deadline (the toss's lead and a whole pick away), never at a safety read before it.
      let quietFrom: number | undefined;
      if (!blocked) {
        await socketOf(friend).waitUp();
        await quietFor(friend, '/api/v1/starts/', 0, 1_000);
        quietFrom = Date.now();
      }
      // Nobody picks: the first pick's clock runs out, and the server takes a ball for them.
      const told = { timeout: DRAFT_LEAD_MS + DRAFT_PICK_MS + 10_000 };
      // The one whose pick it was is told, briefly (3 s), in the turn line; the other isn't. Each
      // phone is read as soon as its pick shows, both at once, inside that time.
      const tolds = await Promise.all(
        [sender, friend].map(async (page) => {
          await stepOf(page).locator('.draft-slot:not(.draft-slot-empty)').first().waitFor(told);
          return stepOf(page)
            .locator('.draft-turn-text')
            .filter({ hasText: /^Time’s up: picked .+ for you/ })
            .count();
        }),
      );
      expect(tolds.toSorted(), 'one phone told of its auto pick').toStrictEqual([0, 1]);
      if (quietFrom !== undefined) {
        const [next] = readTimesFrom(friend, '/api/v1/starts/', quietFrom);
        expect(next, 'a read at the deadline').toBeDefined();
        expect((next ?? 0) - quietFrom, 'no safety read before it').toBeGreaterThan(
          LINEUP_SAFETY_MS,
        );
      }
      await draftTogether([{ page: sender }, { page: friend }]);
      await expect
        .poll(
          () =>
            panelOf(friend)
              .getByText(/forfeit|didn’t arrive/i)
              .count(),
          {
            timeout: 5_000,
          },
        )
        .toBe(0);
      expect(phones.errors).toStrictEqual([]);
    },
  );
});
