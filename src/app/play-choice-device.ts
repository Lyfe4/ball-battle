// What Play starts, remembered on this device (ADR 0081 addendum): the one way it is saved, from
// the Play tab's What to play and from the who sheet's Change (ADR 0089 addendum of 2026-11-29),
// and the way whoever shows it hears of a change (the Play tab's box, under the who sheet).
import { firstSeries } from './first-series-device.ts';
import { savePlayChoice, type PlayChoice } from './modes.ts';

type Storage = Parameters<typeof savePlayChoice>[0];

const listeners: (() => void)[] = [];

/** Remembers `choice` (a format chosen is no longer new, ADR 0090) and tells the listeners. */
export function rememberPlayChoice(storage: Storage, choice: PlayChoice): void {
  savePlayChoice(storage, choice);
  firstSeries.chose(choice.opponent === 'friend' ? choice.friend.format : choice.bot.format);
  for (const listener of listeners) listener();
}

/** Calls `listener` after every choice remembered on this page. */
export function onPlayChoice(listener: () => void): void {
  listeners.push(listener);
}
