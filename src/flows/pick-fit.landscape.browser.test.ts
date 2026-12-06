// Every round's pick fits this project's screen (ADR 0106, pick-fit-flow.ts).
import { describe, it } from 'vitest';
import { runPickFitFlow } from './pick-fit-flow.ts';

describe('the round pick', () => {
  it('fits every kind of pick, Plan ahead closed, and opens it in place', async () => {
    await runPickFitFlow();
  }, 600_000);
});
