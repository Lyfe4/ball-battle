// Home's "Back to your match" asked again (ADR 0053, 0099), with fake timers: every 10 s with no
// pokes; with them, a `match` poke reads at once and the wait is a safety read or just after a
// lobby's stop; nothing while hidden (one read when shown), nothing once there is no match or home
// is left, and the socket let go then.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createHomeAsk,
  HOME_ASK_MS,
  HOME_SAFETY_MS,
  HOME_STOP_MARGIN_MS,
  homeAnswer,
  type HomeAnswer,
} from './home-ask.ts';
import { fakeHub } from './poke-hub-support.ts';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function home(answer: HomeAnswer = { back: true }) {
  const fake = fakeHub();
  let reads = 0;
  let shown = true;
  let hidden = false;
  let next = answer;
  const ask = createHomeAsk({
    read: () => {
      reads += 1;
      return Promise.resolve(next);
    },
    shown: () => shown,
    hidden: () => hidden,
    hub: fake.hub,
  });
  return {
    ask,
    fake,
    reads: () => reads,
    answer: (value: HomeAnswer) => {
      next = value;
    },
    leave: () => {
      shown = false;
    },
    hide: (value: boolean) => {
      hidden = value;
      ask.visibility();
    },
  };
}

describe('home asking about the match to go back to', () => {
  it('asks every 10 s without pokes', async () => {
    const { ask, reads } = home();
    ask.ask();
    await vi.advanceTimersByTimeAsync(0);
    expect(reads()).toBe(1);
    await vi.advanceTimersByTimeAsync(HOME_ASK_MS * 3);
    expect(reads()).toBe(4);
  });

  it('with pokes, reads on a match poke and otherwise only the safety read', async () => {
    const { ask, fake, reads } = home();
    ask.ask();
    await vi.advanceTimersByTimeAsync(0);
    fake.state(true);
    await vi.advanceTimersByTimeAsync(0);
    const up = reads();
    expect(up, 'a move to up reads once').toBe(2);
    await vi.advanceTimersByTimeAsync(HOME_SAFETY_MS - 1);
    expect(reads()).toBe(up);
    fake.poke('match');
    await vi.advanceTimersByTimeAsync(0);
    expect(reads()).toBe(up + 1);
    fake.poke('inbox');
    await vi.advanceTimersByTimeAsync(0);
    expect(reads(), 'only match pokes').toBe(up + 1);
  });

  it('reads just after a lobby would stop, pokes or not', async () => {
    const { ask, fake, reads } = home(homeAnswer(true, 4_000));
    ask.ask();
    await vi.advanceTimersByTimeAsync(0);
    fake.state(true);
    await vi.advanceTimersByTimeAsync(0);
    const before = reads();
    await vi.advanceTimersByTimeAsync(4_000 + HOME_STOP_MARGIN_MS);
    expect(reads()).toBe(before + 1);
  });

  it('asks nothing while hidden, and once when shown again', async () => {
    const { ask, reads, hide } = home();
    ask.ask();
    await vi.advanceTimersByTimeAsync(0);
    hide(true);
    await vi.advanceTimersByTimeAsync(HOME_ASK_MS * 5);
    expect(reads()).toBe(1);
    hide(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(reads()).toBe(2);
  });

  it('stops, and lets the socket go, once there is no match or home is left', async () => {
    const { ask, fake, reads, answer, leave } = home();
    ask.ask();
    await vi.advanceTimersByTimeAsync(0);
    expect(fake.wants()).toBe(1);
    answer({ back: false });
    await vi.advanceTimersByTimeAsync(HOME_ASK_MS);
    expect(reads()).toBe(2);
    expect(fake.wants()).toBe(0);
    await vi.advanceTimersByTimeAsync(HOME_ASK_MS * 3);
    expect(reads()).toBe(2);
    answer({ back: true });
    ask.ask();
    await vi.advanceTimersByTimeAsync(0);
    leave();
    await vi.advanceTimersByTimeAsync(HOME_ASK_MS);
    expect(reads(), 'the read due when home was left finds it gone').toBe(3);
    expect(fake.wants()).toBe(0);
  });
});
