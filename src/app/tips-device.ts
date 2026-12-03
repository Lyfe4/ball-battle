// This device's tips (tips.ts), one for the page: the arena, the series and settings show them, and
// the progress sync (ADR 0102) learns and sends what they have shown.
import { browserStorage } from './storage.ts';
import { createTips } from './tips.ts';

export const tips = createTips(browserStorage);
