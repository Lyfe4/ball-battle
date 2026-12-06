// The draft's versus strip (strip-names-flow.ts) at 390 x 664 (Safari with its toolbars): every ball's name on one line.
import { describe, it } from 'vitest';
import { runStripNamesFlow } from './strip-names-flow.ts';

describe('the draft’s versus strip', () => {
  it('shows every ball’s name whole on one line', async () => {
    await runStripNamesFlow();
  }, 60_000);
});
