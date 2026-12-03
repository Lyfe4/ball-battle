// The slower start is presentation time only (ADR 0007; feedback 1, 4B): a tutorial round played
// frame by frame at its eased pace runs the very ticks, events and result of a headless run and of
// the same round at today's speed; it only takes more frames over its first 10 s of sim time.
import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { getDefinition } from '../sim/definitions.ts';
import { step } from '../sim/step.ts';
import type { SimEvent, WorldState } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { advanceFrame, startPlayback } from './playback.ts';
import { playbackSpeedFor, scaleFrame } from './speed.ts';
import { seriesPace, TUTORIAL_RAMP_TICKS } from './tutorial-pace.ts';

const stepWorld = (world: WorldState) => step(world, BALL_LOOKUP);
const FRAME_MS = 1000 / 60;

interface Run {
  readonly worlds: WorldState[];
  readonly events: SimEvent[];
  /** Frames until the ramp's end, and in all. */
  readonly rampFrames: number;
  readonly frames: number;
}

/** A series round shown frame by frame at 60 fps, its speed asked each frame as the arena asks. */
function shown(start: WorldState, tutorial: boolean, chosen: 1 | 2): Run {
  let playback = startPlayback(start, 900);
  const worlds: WorldState[] = [];
  const events: SimEvent[] = [];
  let frames = 0;
  let rampFrames = 0;
  while (playback.world.match.status === 'running') {
    const speed = playbackSpeedFor('series', chosen, seriesPace(tutorial, playback.world.tick));
    const outcome = advanceFrame(playback, scaleFrame(FRAME_MS, speed), stepWorld, () => ({
      hitStopMs: 0,
    }));
    playback = outcome.playback;
    for (const { result } of outcome.ticks) {
      worlds.push(result.world);
      events.push(...result.events);
    }
    frames++;
    if (playback.world.tick < TUTORIAL_RAMP_TICKS) rampFrames = frames;
  }
  return { worlds, events, rampFrames, frames };
}

function headless(start: WorldState): { worlds: WorldState[]; events: SimEvent[] } {
  const worlds: WorldState[] = [];
  const events: SimEvent[] = [];
  let current = start;
  while (current.match.status === 'running') {
    const result = stepWorld(current);
    current = result.world;
    worlds.push(current);
    events.push(...result.events);
  }
  return { worlds, events };
}

describe('a tutorial round’s slower start changes presentation only', () => {
  it.each<[string, string, number, 1 | 2]>([
    ['brawler', 'storm', 3, 1],
    ['frost', 'archer', 11, 1],
    ['vampire', 'thorns', 5, 2],
  ])(
    '%s vs %s (seed %i) at %ix: the same ticks and result, slower at first',
    (a, b, seed, chosen) => {
      const start = createWorld(seed, [
        getDefinition(BALL_LOOKUP, a),
        getDefinition(BALL_LOOKUP, b),
      ]);
      const expected = headless(start);
      const tutorial = shown(start, true, chosen);
      const today = shown(start, false, chosen);
      expect(tutorial.worlds).toStrictEqual(expected.worlds);
      expect(tutorial.events).toStrictEqual(expected.events);
      expect(today.worlds).toStrictEqual(expected.worlds);
      expect(tutorial.worlds.at(-1)?.match).toStrictEqual(today.worlds.at(-1)?.match);
      // Slower only over the ramp: about 1 / 0.875 as many frames there, none extra after it.
      if (expected.worlds.length > TUTORIAL_RAMP_TICKS) {
        expect(tutorial.rampFrames).toBeGreaterThan(today.rampFrames * 1.1);
        expect(tutorial.frames - tutorial.rampFrames).toBeLessThanOrEqual(
          today.frames - today.rampFrames + 1,
        );
      }
    },
  );

  it('a series that is no tutorial plays at today’s speed from its first tick', () => {
    for (const tick of [0, 1, 300, TUTORIAL_RAMP_TICKS, 5000]) {
      expect(seriesPace(false, tick)).toBe(1);
      expect(playbackSpeedFor('series', 2, seriesPace(false, tick))).toBe(2);
    }
    expect(seriesPace(true, 0)).toBe(0.75);
  });
});
