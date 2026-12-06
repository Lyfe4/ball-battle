// The draft's versus strip (strip-names-flow.ts) at 375 x 812 with real taps: every ball's name on one line.
import { describe, it } from 'vitest';
import { runStripNamesFlow } from './strip-names-flow.ts';

describe('the draft’s versus strip', () => {
  it('shows every ball’s name whole on one line', async () => {
    await runStripNamesFlow();
  }, 60_000);
});
