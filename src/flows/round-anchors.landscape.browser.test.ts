// The round screens in the one frame (round-anchors-flow.ts) at 812 x 375 and, in landscape-small, 667 x 320 (a phone sideways).
import { describe, it } from 'vitest';
import { checkRoundAnchors } from './round-anchors-flow.ts';

describe('the round screens', () => {
  it('have the header row of every screen, round 1 and round 2 alike', async () => {
    await checkRoundAnchors();
  }, 120_000);
});
