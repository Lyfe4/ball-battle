// Home with a draft held after the device went back to its guided first series (home-held-flow.ts).
import { describe, it } from 'vitest';
import { runHomeHeldFlow } from './home-held-flow.ts';

describe('home with a draft held never shows the guided first visit', () => {
  it('shows Resume draft and New series, through Show all tips again and a reload', async () => {
    await runHomeHeldFlow();
  }, 120_000);
});
