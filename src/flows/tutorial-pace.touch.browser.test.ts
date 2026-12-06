// A coached series starts slower (ADR 0090 addendum, tutorial-pace.ts) through the real page at
// 375 x 812 with real taps: the device's first draft, under its coach, then its round 1, then the
// same series again (New series, the same pinned seed, the same picks) with no coach. The page's
// animation frames are held to a fixed 60 a second on a clock of their own, so a frame plays as
// many ticks as the speed says, whatever the machine; each frame's first ball is recorded where it
// is drawn. Over round 1's first half second each frame of the coached fight moves its ball about
// 0.75 as far as a frame of the same fight uncoached, which moves it as far as the sim says at 1x.
// Presentation only (ADR 0007): both are the same fight, from the same place.
//
// A frame's move, not the half second's total: a heavy hit's hit-stop (ADR 0007, `hitStopOf`) holds
// the fight for the same real time at any pace, so it takes a larger share of the slower run's half
// second. Since the hit effects of ADR 0100 (2026-12-03) the lighter bumps that pause include this
// seed's first one, and the totals came out 0.684 apart. The typical (median) move of the frames
// that move is the pace, whatever pauses there are.
import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { SPEED_STORAGE_KEY } from '../app/speed.ts';
import { READY_CARD_STORAGE_KEY } from '../app/tips.ts';
import { FIRST_DRAFT_STEPS } from '../ui/draft-text.ts';
import { pressFight, settle, tossed, until, visible } from './page-support.ts';
import { PICKING_KEY } from './picking-key.ts';
import { follow, onScreen, openAs } from './shell-routes-support.ts';
import { PICK } from './pick-support.ts';

const DRAFT = '?mode=bo5&fmt=reveal&step=draft';
const FRAME_MS = 1000 / 60;
/** Frames measured from round 1's first move: before the balls can meet, so no hit-stop. */
const MEASURED_FRAMES = 30;

const one = (selector: string) => {
  const [only] = visible(selector);
  if (only === undefined) throw new Error(`No ${selector}`);
  return only;
};
const turn = () => visible('.draft-turn')[0]?.dataset['turn'];
const phase = () => document.querySelector<HTMLElement>('#series')?.dataset['phase'];

/** The frame being drawn, by number; each frame's time is its number on a 60 a second clock. */
let frameNumber = 0;

/** Holds the page's animation frames to 60 a second of their own time, at about that real pace. */
function steadyFrames(): void {
  let queue: FrameRequestCallback[] = [];
  const next = () => {
    const due = queue;
    queue = [];
    frameNumber += 1;
    for (const callback of due) callback(frameNumber * FRAME_MS);
    setTimeout(next, FRAME_MS);
  };
  window.requestAnimationFrame = (callback) => {
    queue.push(callback);
    return queue.length;
  };
  setTimeout(next, FRAME_MS);
}

/** The first round ball's centre drawn in each frame on the arena, by frame number. */
const drawn = new Map<number, { readonly x: number; readonly y: number }>();
function recordBalls(): void {
  const prototype = CanvasRenderingContext2D.prototype;
  const arc = Object.getOwnPropertyDescriptor(prototype, 'arc')?.value as typeof prototype.arc;
  prototype.arc = function (this, x, y, radius, ...rest) {
    if (radius === 50 && this.canvas.id === 'arena' && !drawn.has(frameNumber)) {
      drawn.set(frameNumber, { x, y });
    }
    arc.call(this, x, y, radius, ...rest);
  };
}

/** Drafts by taking the first free ball each turn, as the same draft again would. */
async function draftFirstFree(): Promise<void> {
  await tossed();
  for (;;) {
    await until(() => turn() !== 'b', 10_000, 'the bot to pick', false);
    if (turn() !== 'a') break;
    const free = visible('.draft-step .ball-tile').find(
      (node) => node.getAttribute('aria-disabled') !== 'true',
    );
    if (free === undefined) throw new Error('No ball to take');
    await userEvent.click(free);
    await userEvent.click(one('.draft-step .screen-footer .hud-button-primary'));
    await settle();
  }
  await until(() => location.search.includes('step=answer'), 5_000, 'round 1’s pick', false);
}

/** The middle value of `values` (the mean of the middle two for an even count). */
function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const half = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[half] ?? 0)
    : ((sorted[half - 1] ?? 0) + (sorted[half] ?? 0)) / 2;
}

/**
 * Round 1 from its first pick: where its ball starts, and how far it typically moves in a frame
 * that moves it (a hit-stop's still frames left out) over the measured frames from its first move.
 */
async function roundOne(): Promise<{ readonly from: string; readonly stride: number }> {
  await userEvent.click(one(`.answer-step ${PICK}`));
  await until(() => phase() === 'playing', 5_000, 'round 1 to play', false);
  drawn.clear();
  const moved = () => {
    const frames = [...drawn.keys()].sort((a, b) => a - b);
    const first = frames.findIndex((frame, at) => {
      const [before, now] = [drawn.get(frames[at - 1] ?? -1), drawn.get(frame)];
      return (
        before !== undefined && now !== undefined && (before.x !== now.x || before.y !== now.y)
      );
    });
    return first < 0 ? undefined : frames.slice(first - 1, first + MEASURED_FRAMES);
  };
  await until(
    () => {
      pressFight();
      return (moved()?.length ?? 0) > MEASURED_FRAMES;
    },
    15_000,
    'round 1’s first half second',
    false,
  );
  const frames = moved() ?? [];
  const steps: number[] = [];
  for (let at = 1; at < frames.length; at += 1) {
    const [a, b] = [drawn.get(frames[at - 1] ?? -1), drawn.get(frames[at] ?? -1)];
    if (a !== undefined && b !== undefined) steps.push(Math.hypot(b.x - a.x, b.y - a.y));
  }
  const moving = steps.filter((step) => step > 0);
  // Most of the half second moves: a hit-stop holds a few frames, never most of them.
  expect(
    moving.length,
    `frames that moved: ${steps.map((step) => step.toFixed(1)).join(' ')}`,
  ).toBeGreaterThan(MEASURED_FRAMES / 2);
  // Consecutive frames only: a frame with no ball drawn would hide a move.
  expect(frames.at(-1), 'every measured frame drew the ball').toBe(
    (frames[0] ?? 0) + MEASURED_FRAMES,
  );
  const start = drawn.get(frames[0] ?? -1);
  return { from: `${String(start?.x)},${String(start?.y)}`, stride: median(moving) };
}

describe('a coached series starts slower', () => {
  it('plays the first draft’s round 1 at about 0.75x, the same series uncoached at 1x', async () => {
    localStorage.removeItem(PICKING_KEY);
    localStorage.setItem(READY_CARD_STORAGE_KEY, 'off');
    localStorage.setItem(SPEED_STORAGE_KEY, '1');
    steadyFrames();
    recordBalls();
    await openAs({ online: false, accounts: false }, '');
    await onScreen('home');

    // The device's first draft: its coach is up, so the series is a tutorial.
    await userEvent.click(one('.home-play'));
    await until(() => location.search === DRAFT, 5_000, 'Play’s draft', false);
    expect(visible('.draft-guide .coach-title').map((node) => node.textContent)).toStrictEqual([
      FIRST_DRAFT_STEPS.title,
    ]);
    await draftFirstFree();
    const coached = await roundOne();

    // Held, then forgotten: New series drafts again, on the same seed, with no coach.
    await follow('');
    await onScreen('home');
    await userEvent.click(one('.home-new-series'));
    await until(() => location.search === DRAFT, 5_000, 'a new draft', false);
    expect(visible('.draft-guide .coach-title')).toHaveLength(0);
    await draftFirstFree();
    const plain = await roundOne();

    expect(coached.from, 'the same fight from the same place').toBe(plain.from);
    expect(plain.stride, 'the ball moves at 1x uncoached').toBeGreaterThan(0);
    const share = coached.stride / plain.stride;
    // 0.75x, easing up from the start: 9.7 of 12.8 world units a frame (0.76) on this seed.
    expect(
      share,
      `coached ${String(coached.stride)}, plain ${String(plain.stride)}`,
    ).toBeGreaterThan(0.7);
    expect(share, `coached ${String(coached.stride)}, plain ${String(plain.stride)}`).toBeLessThan(
      0.82,
    );
  }, 120_000);
});
