// The draft's pick slots in a later draft of the page (draft-slots-flow.ts) at the browsers-full
// project's 1920 x 1080, and at 1440 x 900 in a frame that size.
import { describe, it } from 'vitest';
import { runDraftSlotsFlow } from './draft-slots-flow.ts';

describe('the draft’s pick slots in a later draft', () => {
  it('keep every card whole, its circle inside, at 1920 x 1080', async () => {
    await runDraftSlotsFlow();
  }, 60_000);

  it('keep every card whole, its circle inside, at 1440 x 900', async () => {
    await runDraftSlotsFlow({ width: 1440, height: 900 });
  }, 60_000);
});
