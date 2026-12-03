import { describe, expect, it } from 'vitest';
import { TICK_RATE } from '../sim/constants.ts';
import { TUTORIAL_RAMP_TICKS, TUTORIAL_START_PACE, tutorialPace } from './tutorial-pace.ts';

describe('a tutorial round’s slower start (feedback 1, 4B)', () => {
  it('starts at 0.75x and eases to 1x over the first 10 s of sim time', () => {
    expect(TUTORIAL_START_PACE).toBe(0.75);
    expect(TUTORIAL_RAMP_TICKS).toBe(10 * TICK_RATE);
    expect(tutorialPace(0)).toBe(0.75);
    expect(tutorialPace(TUTORIAL_RAMP_TICKS / 2)).toBe(0.875);
    expect(tutorialPace(TUTORIAL_RAMP_TICKS)).toBe(1);
    expect(tutorialPace(TUTORIAL_RAMP_TICKS * 5)).toBe(1);
  });

  it('never slows down as the round goes on', () => {
    let before = 0;
    for (let tick = 0; tick <= TUTORIAL_RAMP_TICKS + 60; tick++) {
      const pace = tutorialPace(tick);
      expect(pace).toBeGreaterThanOrEqual(before);
      before = pace;
    }
  });
});
