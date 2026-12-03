// Where every later coach sits (coach-placement-flow.ts) at 375 x 812, a phone with real taps.
import { describe, it } from 'vitest';
import { runCoachPlacementFlow } from './coach-placement-flow.ts';

describe('the coaches, where they sit', () => {
  it('each points into what it explains, over nothing the player needs', async () => {
    await runCoachPlacementFlow();
  }, 60_000);
});
