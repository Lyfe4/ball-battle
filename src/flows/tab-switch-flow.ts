// Switching tabs moves nothing (ADR 0087, "nothing jumps"): signed in with friends, the flow walks
// every tab and back to Play, twice, and checks that the tab bar's words and icons sit on the same
// pixels on every screen and that, where the browser reports layout shifts (Chromium), their sum
// over the whole walk stays within TAB_SWITCH_CLS. Shifts are counted whether or not input came
// just before: a real tap would hide them from the browser's own score, but a player still sees
// them. Before the fix, each switch between Play and Friends on a desktop scored 0.27: the panel
// every screen sits in (`.hud`) moved from beside the demo court to the frame, and the tab on
// show's wider icon pushed its word along.
import { expect } from 'vitest';
import { ACCOUNT_STORAGE_KEY } from '../app/online-device.ts';
import { frames, settle, visible } from './page-support.ts';
import { onScreen, openAs, screenOn, tabLabels, tabLink } from './shell-routes-support.ts';

/** The most layout shift a whole walk of the tabs may score (the first paint's own bound). */
export const TAB_SWITCH_CLS = 0.02;

const FRIENDS = [
  { id: 'f-1', name: 'Jo', status: 'offline', record: { wins: 3, losses: 2 } },
  { id: 'f-2', name: 'Robin', status: 'online' },
];
const SIGNED_IN = {
  '/api/v1/me': { name: 'robin_b', account: true, username: 'robin_b' },
  '/api/v1/me/inbox': { friends: FRIENDS, requests: 1, invites: [], turns: [] },
  '/api/v1/friends': {
    code: '7KQ2M9XD',
    friends: FRIENDS,
    incoming: [],
    outgoing: [],
    blocked: [],
  },
};

interface Shift {
  readonly value: number;
  readonly sources: readonly { readonly node?: Node | null }[];
}

/** Every layout shift from now, with what moved; `stop` ends the watch. */
function watchShifts(): { stop(): Shift[] } | undefined {
  if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) return undefined;
  const shifts: Shift[] = [];
  const observer = new PerformanceObserver((list) => {
    shifts.push(...(list.getEntries() as unknown as Shift[]));
  });
  observer.observe({ type: 'layout-shift' });
  return {
    stop() {
      shifts.push(...(observer.takeRecords() as unknown as Shift[]));
      observer.disconnect();
      return shifts;
    },
  };
}

const named = (node: Node | null | undefined): string =>
  node instanceof Element
    ? `${node.tagName.toLowerCase()}${node.id === '' ? '' : `#${node.id}`}.${node.getAttribute('class') ?? ''}`
    : String(node?.nodeName);

/** Where each tab's word and icon sit. */
function tabBoxes(): string[] {
  return visible('nav.tab-bar .tab-bar-tab').map((tab) => {
    const at = (node: Element | null) => {
      const box = node?.getBoundingClientRect();
      return box === undefined ? 'none' : `${box.x.toFixed(1)},${box.y.toFixed(1)}`;
    };
    return `${at(tab.querySelector('.tab-bar-label'))} ${at(tab.querySelector('.tab-bar-icon'))}`;
  });
}

/** Opens Play signed in and walks every tab and back, twice (above). */
export async function checkTabSwitches(): Promise<void> {
  localStorage.setItem(ACCOUNT_STORAGE_KEY, '1');
  await openAs({ online: true, accounts: true }, '', SIGNED_IN);
  await onScreen('home');
  await document.fonts.ready;
  await frames(3);
  const labels = tabLabels();
  expect(labels).toContain('Friends');
  const before = tabBoxes();
  const watch = watchShifts();
  const seen: Record<string, string[]> = {};
  for (let round = 0; round < 2; round++) {
    for (const label of [...labels.slice(1), labels[0] ?? 'Play']) {
      tabLink(label).click();
      await settle();
      await frames(3);
      // Each screen's reads land (answered at once): what they fill in must not move anything.
      await new Promise((resolve) => setTimeout(resolve, 250));
      seen[`${label} (${screenOn() ?? '?'})`] = tabBoxes();
    }
  }
  const shifts = watch?.stop() ?? [];
  const total = shifts.reduce((sum, shift) => sum + shift.value, 0);
  const moved = [
    ...new Set(shifts.flatMap((shift) => shift.sources.map((source) => named(source.node)))),
  ];
  expect({
    tabs: Object.fromEntries(Object.entries(seen).map(([key, boxes]) => [key, boxes.join(' | ')])),
    shift: total <= TAB_SWITCH_CLS ? 'within' : `${total.toFixed(3)} from ${moved.join(', ')}`,
  }).toStrictEqual({
    tabs: Object.fromEntries(Object.keys(seen).map((key) => [key, before.join(' | ')])),
    shift: 'within',
  });
}
