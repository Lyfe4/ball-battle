// The draft's pick slots in a later draft of the page (draft-slots-flow.ts) at 1280 x 800, the
// browsers-wide project.
import { describe, it } from 'vitest';
import { runDraftSlotsFlow } from './draft-slots-flow.ts';

describe('the draft’s pick slots in a later draft', () => {
  it('keep every card whole, its circle inside', async () => {
    await runDraftSlotsFlow();
  }, 60_000);
});
