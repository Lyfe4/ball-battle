// The draft flow (draft-flow.ts, ADR 0095) at 812 x 375, a phone turned sideways, the
// browsers-landscape project, and at 667 x 320 in browsers-landscape-small: the beside layout, one
// whole drafted series, the main action in view at every step (draft-fit.ts, 2026-12-07).
import { describe, it } from 'vitest';
import { runDraftFlow } from './draft-flow.ts';

describe('a draft against the bot, sideways', () => {
  it('drafts and plays a whole series beside the pool', async () => {
    await runDraftFlow(['normal']);
  }, 600_000);
});
