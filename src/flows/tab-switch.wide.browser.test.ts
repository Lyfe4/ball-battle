// Switching tabs moves nothing on a desktop's rail (1280 x 800): tab-switch-flow.ts.
import { describe, it } from 'vitest';
import { checkTabSwitches } from './tab-switch-flow.ts';

describe('switching tabs on a desktop', () => {
  it('keeps the rail and the page still', async () => {
    await checkTabSwitches();
  }, 60_000);
});
