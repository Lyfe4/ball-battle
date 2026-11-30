import { describe, expect, it } from 'vitest';
import { YOUR_PICK_TITLE } from '../ui/draft-text.ts';
import { createTurnAlert, TURN_BUZZ_MS } from './turn-alert.ts';

/** A page whose visibility the test sets, with the alert on it. */
function page({ reduced = false, vibrates = true } = {}) {
  const listeners: (() => void)[] = [];
  const doc = {
    hidden: false,
    title: 'BallBattle',
    addEventListener: (_type: string, listener: () => void) => {
      listeners.push(listener);
    },
  };
  const heard = { cues: 0, buzzes: [] as (readonly number[])[] };
  const alert = createTurnAlert({
    document: doc,
    cue: () => {
      heard.cues += 1;
    },
    reducedMotion: () => reduced,
    ...(vibrates
      ? {
          vibrate: (pattern: readonly number[]) => {
            heard.buzzes.push(pattern);
          },
        }
      : {}),
  });
  const visible = (seen: boolean) => {
    doc.hidden = !seen;
    for (const listener of listeners) listener();
  };
  return { doc, heard, alert, visible };
}

describe('the turn alert', () => {
  it('sounds and buzzes once when a pick becomes the player’s, not on every draw', () => {
    const { heard, alert } = page();
    alert.turn(false);
    alert.turn(true);
    alert.turn(true);
    // The second of two in a row is the same turn.
    alert.turn(true);
    expect(heard).toStrictEqual({ cues: 1, buzzes: [TURN_BUZZ_MS] });
    alert.turn(false);
    alert.turn(true);
    expect(heard.cues).toBe(2);
  });

  it('never buzzes with Reduce motion, and plays on where the device can’t buzz', () => {
    const still = page({ reduced: true });
    still.alert.turn(true);
    expect(still.heard).toStrictEqual({ cues: 1, buzzes: [] });
    const none = page({ vibrates: false });
    none.alert.turn(true);
    expect(none.heard.cues).toBe(1);
  });

  it('names the tab "Your pick!" only while the pick waits in the background', () => {
    const { doc, alert, visible } = page();
    alert.turn(true);
    expect(doc.title).toBe('BallBattle');
    visible(false);
    expect(doc.title).toBe(YOUR_PICK_TITLE);
    visible(true);
    expect(doc.title).toBe('BallBattle');
    visible(false);
    expect(doc.title).toBe(YOUR_PICK_TITLE);
    // The pick is taken (the clock, or the other phone moved on): the title comes back hidden too.
    alert.turn(false);
    expect(doc.title).toBe('BallBattle');
    alert.turn(true);
    expect(doc.title).toBe(YOUR_PICK_TITLE);
  });

  it('leaves a title another screen set meanwhile', () => {
    const { doc, alert, visible } = page();
    alert.turn(true);
    visible(false);
    doc.title = 'Round 1 · BallBattle';
    visible(true);
    expect(doc.title).toBe('Round 1 · BallBattle');
  });
});
