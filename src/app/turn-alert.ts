// The player's draft pick, hard to miss (2026-11-30): when a pick becomes theirs, a short sound
// (only with sound on, sound.ts's `cue`) and a buzz on a phone that can (never with Reduce motion,
// the game's or the device's); and while it is theirs and the page is in the background, the tab
// says "Your pick!", its own title back as soon as the page is seen or the pick is no longer
// theirs. A pick that stays theirs (the second of two in a row) is the same turn: no second call.
import { YOUR_PICK_TITLE } from '../ui/draft-text.ts';

/** A buzz short enough not to startle: two taps. */
export const TURN_BUZZ_MS: readonly number[] = [60, 80, 60];

/** The page as the alert reads it: whether it is in the background, and its title. */
export interface TurnAlertPage {
  readonly hidden: boolean;
  title: string;
  addEventListener(type: 'visibilitychange', listener: () => void): void;
}

export interface TurnAlertDeps {
  readonly document: TurnAlertPage;
  /** The turn's sound, through the game's sound settings. */
  readonly cue: () => void;
  /** Whether to move less now (motion.ts). */
  readonly reducedMotion: () => boolean;
  /** The device's vibration, where it has one. */
  readonly vibrate?: (pattern: readonly number[]) => void;
}

export interface TurnAlert {
  /** Whether the pick due is the player's now; called on every draw, it acts only on a change. */
  turn(yours: boolean): void;
}

export function createTurnAlert(deps: TurnAlertDeps): TurnAlert {
  const doc = deps.document;
  let yours = false;
  /** The tab's own title while it says "Your pick!". */
  let saved: string | undefined;

  function title(): void {
    const show = yours && doc.hidden;
    if (show && saved === undefined) {
      saved = doc.title;
      doc.title = YOUR_PICK_TITLE;
    } else if (!show && saved !== undefined) {
      // A screen that named the tab since keeps its own name.
      if (doc.title === YOUR_PICK_TITLE) doc.title = saved;
      saved = undefined;
    }
  }
  doc.addEventListener('visibilitychange', title);

  return {
    turn(next) {
      if (next && !yours) {
        deps.cue();
        if (!deps.reducedMotion()) {
          try {
            deps.vibrate?.(TURN_BUZZ_MS);
          } catch {
            // A browser that refuses (no tap on the page yet): the sound and the banner still say it.
          }
        }
      }
      yours = next;
      title();
    },
  };
}
