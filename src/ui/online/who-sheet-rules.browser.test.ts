// The who sheet's rules line (ADR 0089 addendum of 2026-11-29): Change beside it changes the rules in
// place, the friend still picked; and the line above the button that says why Live became by turns
// for a friend not online, only while it did.
import { afterEach, describe, expect, it } from 'vitest';
import '../../style.css';
import {
  LIVE,
  SOME,
  checked,
  dialog,
  mount,
  row,
  sendButton,
  shown,
  texts,
} from './who-sheet-support.ts';

afterEach(() => {
  dialog()?.close();
  dialog()?.remove();
});

describe('the who sheet’s rules (ADR 0089 addendum of 2026-11-29)', () => {
  it('changes the rules in place from Change, the friend still picked (addendum of 2026-11-29)', () => {
    const { sheet, changes, sent } = mount();
    sheet.open(SOME, { ...LIVE, turns: true }, { friend: 'f-Robin' });
    const change = shown('.who-sheet-change')[0];
    expect(change?.textContent).toBe('Change');
    expect(change?.getAttribute('aria-label')).toBe('Change mode: by turns, Best of 3, Reveal');
    expect(sendButton().textContent).toBe('Play Robin by turns');
    change?.click();
    expect(changes.map((one) => one.setup)).toStrictEqual([{ ...LIVE, turns: true }]);
    // What to play says live, Best of 5: the line, the hints and the button follow at once.
    changes[0]?.changed({ ...LIVE, bestOf: 5 });
    expect(texts('.who-sheet-rules')).toStrictEqual(['Live · Best of 5 · Reveal']);
    expect(shown('.who-sheet-change')[0]?.getAttribute('aria-label')).toBe(
      'Change mode: live, Best of 5, Reveal',
    );
    expect(checked()).toStrictEqual(['Robin']);
    expect(texts('.who-row[data-who="f-Robin"] .friends-status')).toStrictEqual(['Online · live']);
    expect(texts('.who-row[data-who="f-Lukasz"] .friends-status')).toStrictEqual([
      'Not online · by turns instead',
    ]);
    expect(sendButton().textContent).toBe('Challenge Robin');
    expect(sendButton().getAttribute('aria-label')).toBe(
      'Challenge Robin live, Best of 5 · Reveal',
    );
    expect(sent).toStrictEqual([]);
  });

  it('says why Live became by turns above the button, only while it did (2026-11-29)', () => {
    const { sheet, changes } = mount();
    sheet.open(SOME, LIVE);
    const note = () => dialog()?.querySelector<HTMLElement>('.who-sheet-note');
    const open = () => note()?.hasAttribute('data-open');
    expect(open()).toBe(false);
    row('Lukasz').click();
    expect(open()).toBe(true);
    expect(note()?.textContent).toBe(
      'Lukasz isn’t online, so this one’s by turns. It waits for them.',
    );
    expect(sendButton().textContent).toBe('Play Lukasz by turns');
    expect(sendButton().getAttribute('aria-describedby')).toBe('who-sheet-note');
    row('Mina').click();
    expect(note()?.textContent).toBe(
      'Mina is in a match, so this one’s by turns. It waits for them.',
    );
    row('Robin').click();
    expect(open()).toBe(false);
    expect(sendButton().hasAttribute('aria-describedby')).toBe(false);
    row('Lukasz').click();
    // By turns chosen: nothing switched, nothing to say.
    shown('.who-sheet-change')[0]?.click();
    changes[0]?.changed({ ...LIVE, turns: true });
    expect(open()).toBe(false);
    expect(sendButton().textContent).toBe('Play Lukasz by turns');
  });
});
