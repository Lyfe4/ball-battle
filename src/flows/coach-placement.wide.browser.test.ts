// Where every later coach sits (coach-placement-flow.ts) at 1280 x 800, a laptop.
import { describe, it } from 'vitest';
import { runCoachPlacementFlow } from './coach-placement-flow.ts';

describe('the coaches, where they sit', () => {
  it('each points into what it explains, over nothing the player needs', async () => {
    await runCoachPlacementFlow();
  }, 60_000);
});
