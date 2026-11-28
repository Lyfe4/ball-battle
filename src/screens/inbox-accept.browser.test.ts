// Accepting a friend's live challenge on the incoming banner (2026-11-29): busy from the tap with
// No thanks held, through a slow accept and its own poke (the inbox answers without the challenge
// before the accept does: on staging the banner went and the old screen sat still); a double tap
// sends one; a failure is said on the banner, the challenge kept, and Accept tries again.
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../style.css';
import { INBOX, press, shown, TOKEN, until, watch } from './inbox-watch-support.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Accept on the incoming banner', () => {
  it('stays busy through a slow accept, its own poke and a double tap; one accept goes', async () => {
    const { inboxWatch, root, went, answer, slowAccept, finish } = watch();
    slowAccept();
    inboxWatch.signedIn(true);
    await until(() => !root.hidden, 'the card');
    const accept = root.querySelector<HTMLButtonElement>('.incoming-accept');
    const decline = root.querySelector<HTMLButtonElement>('.incoming-decline');
    press(root, 'Accept');
    // Busy at once (the ball after BUSY_SHOW_MS), and No thanks held: one answer at a time.
    expect(accept?.getAttribute('aria-busy')).toBe('true');
    expect(decline?.getAttribute('aria-disabled')).toBe('true');
    // The accept's own poke: the inbox answers without the challenge. The banner stays, busy.
    answer({ ...INBOX, invites: [] });
    inboxWatch.poke();
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(shown(root)).toBe(true);
    expect(accept?.getAttribute('aria-busy')).toBe('true');
    // A second tap, and No thanks, send nothing more.
    accept?.click();
    decline?.click();
    expect(went).toStrictEqual([TOKEN]);
    await finish();
    expect(root.hidden === true).toBe(true);
    expect(decline?.hasAttribute('aria-disabled')).toBe(false);
  });

  it('says why an accept failed on the banner, kept, and Accept tries again', async () => {
    const { inboxWatch, root, went, slowAccept, finish } = watch();
    slowAccept();
    inboxWatch.signedIn(true);
    await until(() => !root.hidden, 'the card');
    press(root, 'Accept');
    await finish('You’re in a match already. One live match at a time.');
    expect(shown(root)).toBe(true);
    expect(root.querySelector('.incoming-failure')?.textContent).toBe(
      'You’re in a match already. One live match at a time.',
    );
    expect(root.querySelector('.incoming-decline')?.hasAttribute('aria-disabled')).toBe(false);
    press(root, 'Accept');
    await finish();
    expect(went).toStrictEqual([TOKEN, TOKEN]);
    expect(root.hidden).toBe(true);
  });
});
