// The draft's sticky banner, Pick for me in it and the hint marks over dimmed balls
// (draft-banner-flow.ts, 2026-12-01) at 390 x 664, an iPhone in Safari with its toolbars.
import { describe, it } from 'vitest';
import { runDraftBannerFlow } from './draft-banner-flow.ts';

describe('the draft banner', () => {
  it('stays off the top edge, holds Pick for me and keeps the marks on top', async () => {
    await runDraftBannerFlow();
  }, 120_000);
});
