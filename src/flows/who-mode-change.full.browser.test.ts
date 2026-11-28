// Change on the who sheet at 1920 x 1080 (ADR 0089 addendum of 2026-11-29): who-mode-change-flow.ts.
import { it } from 'vitest';
import { MODE_CHANGE_TIMEOUT_MS, modeChangeFlow } from './who-mode-change-flow.ts';

it(
  'changes the rules from the who sheet, the friend still picked',
  () => modeChangeFlow(),
  MODE_CHANGE_TIMEOUT_MS,
);
