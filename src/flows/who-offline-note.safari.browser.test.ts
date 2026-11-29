// The offline line on the who sheet at 390 x 664 (2026-11-29): who-offline-note-flow.ts.
import { it } from 'vitest';
import { OFFLINE_NOTE_TIMEOUT_MS, offlineNoteFlow } from './who-offline-note-flow.ts';

it(
  'says why Live became by turns, only while it did',
  () => offlineNoteFlow(),
  OFFLINE_NOTE_TIMEOUT_MS,
);
