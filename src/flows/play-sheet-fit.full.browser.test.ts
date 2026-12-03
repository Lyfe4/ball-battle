// What to play shows every choice whole (play-sheet-fit-flow.ts), at this project's size.
import { it } from 'vitest';
import { SHEET_FIT_TIMEOUT_MS, sheetFitFlow } from './play-sheet-fit-flow.ts';

it('shows every choice whole, its check clear of its name', sheetFitFlow, SHEET_FIT_TIMEOUT_MS);
