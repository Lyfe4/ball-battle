// Where every later coach sits (coach-placement-flow.ts) at 812 x 375 and 667 x 320, a phone turned sideways.
import { describe, it } from 'vitest';
import { runCoachPlacementFlow } from './coach-placement-flow.ts';

describe('the coaches, where they sit', () => {
  it('each points into what it explains, over nothing the player needs', async () => {
    await runCoachPlacementFlow();
  }, 60_000);
});
