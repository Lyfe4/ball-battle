// A coached series starts slower (ADR 0090 addendum, tutorial-pace.ts) through the real page at
// 375 x 812 with real taps: the device's first draft, under its coach, then its round 1, then the
// same series again (New series, the same pinned seed, the same picks) with no coach. The page's
// animation frames are held to a fixed 60 a second on a clock of their own, so a frame plays as
// many ticks as the speed says, whatever the machine; each frame's first ball is recorded where it
// is drawn. Over round 1's first half second the coached fight moves its ball about 0.75 as far as
// the same fight uncoached, which moves it as far as the sim says at 1x. Presentation only (ADR
// 0007): both are the same fight, from the same place.
import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { SPEED_STORAGE_KEY } from '../app/speed.ts';
import { READY_CARD_STORAGE_KEY } from '../app/tips.ts';
import { FIRST_DRAFT_STEPS } from '../ui/draft-text.ts';
import { pressFight, settle, tossed, until, visible } from './page-support.ts';
import { PICKING_KEY } from './picking-key.ts';
import { follow, onScreen, openAs } from './shell-routes-support.ts';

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

/**
 * Round 1 from its first pick: where its ball starts and how far it moves over the measured
 * frames from its first move.
 */
async function roundOne(): Promise<{ readonly from: string; readonly travelled: number }> {
  await userEvent.click(one('.answer-step .pick-row-pick'));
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
  let travelled = 0;
  for (let at = 1; at < frames.length; at += 1) {
    const [a, b] = [drawn.get(frames[at - 1] ?? -1), drawn.get(frames[at] ?? -1)];
    if (a !== undefined && b !== undefined) travelled += Math.hypot(b.x - a.x, b.y - a.y);
  }
  // Consecutive frames only: a frame with no ball drawn would hide a move.
  expect(frames.at(-1), 'every measured frame drew the ball').toBe(
    (frames[0] ?? 0) + MEASURED_FRAMES,
  );
  const start = drawn.get(frames[0] ?? -1);
  return { from: `${String(start?.x)},${String(start?.y)}`, travelled };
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
    expect(plain.travelled, 'the ball moves at 1x uncoached').toBeGreaterThan(0);
    const share = coached.travelled / plain.travelled;
    // 30 frames at 0.75x, easing up from the start: 0.748 on this seed, every run.
    expect(
      share,
      `coached ${String(coached.travelled)}, plain ${String(plain.travelled)}`,
    ).toBeGreaterThan(0.7);
    expect(
      share,
      `coached ${String(coached.travelled)}, plain ${String(plain.travelled)}`,
    ).toBeLessThan(0.82);
  }, 120_000);
});
