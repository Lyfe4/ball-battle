// The draft flow (draft-flow.ts, ADR 0095) at 1920 x 1080, the browsers-full project: a whole
// drafted series against each bot level.
import { describe, it } from 'vitest';
import { runDraftFlow } from './draft-flow.ts';

describe('a draft against the bot', () => {
  it('drafts and plays a whole series against each level, Play drafting by default', async () => {
    await runDraftFlow(['easy', 'normal', 'hard']);
  }, 900_000);
});
