// The way out between rounds (feedback 1, 3B) at 390 x 664, an iPhone in Safari: a Best of 5 in
// Reveal, round 1 played, the next pick's rows run past the fold, and Leave series is still in view
// without a scroll, at the foot of the screen. At the end of the page it rests in its own place
// and covers nothing; asked, it says what leaving does and Stay keeps the series.
import { describe, expect, it } from 'vitest';
import { SPEED_STORAGE_KEY } from '../app/speed.ts';
import { button, settle, tossed, until, visible } from './page-support.ts';
import { openAs } from './shell-routes-support.ts';

const phase = () => document.querySelector<HTMLElement>('#series')?.dataset['phase'];
const leave = () =>
  visible('#series-exit button').find((node) => node.textContent.trim() === 'Leave series');

describe('Leave series between rounds on a small phone', () => {
  it('is in view without a scroll, and covers nothing at the end of the page', async () => {
    localStorage.setItem(SPEED_STORAGE_KEY, '2');
    await openAs(
      { online: false, accounts: false },
      '?mode=bo5&fmt=reveal&step=lineup&la=storm,frost,titan,vampire,archer',
    );
    await until(() => visible('.lineup-step').length > 0, 5_000, 'the lineup', false);
    button('Reveal lineups').click();
    await until(() => visible('.answer-step').length > 0, 5_000, 'round 1’s pick', false);
    await tossed();
    visible('.answer-step .pick-row-pick')[0]?.click();
    await until(() => phase() === 'between', 90_000, 'round 1 to end');
    await settle();

    // More than a screen between rounds, and the way out in view at the top of the page.
    expect(window.scrollY).toBe(0);
    expect(document.documentElement.scrollHeight).toBeGreaterThan(window.innerHeight);
    const box = leave()?.getBoundingClientRect();
    expect(box !== undefined && box.top >= 0 && box.bottom <= window.innerHeight).toBe(true);

    // At the end of the page it rests under the round's story, covering nothing.
    window.scrollTo(0, document.documentElement.scrollHeight);
    await settle();
    const story = visible('#series .match-story')[0]?.getBoundingClientRect();
    const foot = visible('.hud-foot')[0]?.getBoundingClientRect();
    expect(story !== undefined && foot !== undefined && story.bottom <= foot.top).toBe(true);

    // Asked, then Stay: the series is still there, between rounds.
    leave()?.click();
    await settle();
    button('Stay').click();
    await settle();
    expect(phase()).toBe('between');
    expect(leave()).toBeDefined();
  }, 120_000);
});
