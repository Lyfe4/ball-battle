// Switching tabs moves nothing on a phone's bar (375 x 812): tab-switch-flow.ts.
import { describe, it } from 'vitest';
import { checkTabSwitches } from './tab-switch-flow.ts';

describe('switching tabs on a phone', () => {
  it('keeps the bar and the page still', async () => {
    await checkTabSwitches();
  }, 60_000);
});
