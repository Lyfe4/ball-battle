// What the coach says (coach.ts), DOM-free: its steps box's words, and where it is in a guide of
// several.
import type { Steps } from './notice-content.ts';

/** What the coach says: its steps box's words, and where it is in a guide of several. */
export interface CoachTip {
  readonly steps: Steps;
  /** "1 of 3": this tip's place in the guide it belongs to. */
  readonly step?: { readonly at: number; readonly of: number };
}
