// Who this device plays as, as the server says (ADR 0079 addendum of 2026-11-22): `/me` is the
// source of truth, never `localStorage`, which Safari clears after 7 days without a visit while the
// session cookie stays. A device with neither the player hint (a readable cookie the server sets
// beside the session) nor a remembered player is nobody, without a request: a first visit costs
// no function call. The answer updates the device's keys, which stay a cache only.
//
// A session that ended without Log out (deleted from another device, swept, the cookie gone) is
// `ended` (ADR 0102): the device had a player and `/me` says nobody. The page then forgets the
// player as Log out does, so their facts never join whoever plays here next.
import type { Progress } from '../api/progress.ts';
import { hasPlayerHint, type PlayerResponse } from '../api/session.ts';
import type { ApiResult } from './api.ts';
import {
  hasAccount,
  hasGuest,
  rememberAccount,
  rememberGuest,
  type DeviceStorage,
} from './online-device.ts';

/** An account (with its username, if chosen), a guest, nobody, or not known (offline, failing). */
export type WhoAmI =
  | {
      readonly kind: 'account';
      readonly username: string | null;
      /** What the player has seen, from the same read (ADR 0102); absent from an older server. */
      readonly progress?: Progress;
    }
  | { readonly kind: 'guest'; readonly progress?: Progress }
  | {
      readonly kind: 'none';
      /** The device had a player whose session has ended: forget them as Log out does. */
      readonly ended?: true;
    }
  | { readonly kind: 'unknown' };

/** Whether this device may have a player, so asking `/me` is worth a request. */
export function mayHavePlayer(storage: DeviceStorage, cookies: string): boolean {
  return hasPlayerHint(cookies) || hasGuest(storage) || hasAccount(storage);
}

/**
 * Asks `/me` (through `readMe`) where this device may have a player. An account that has played
 * online (`played`) calls `onPlayed`: the device is past the guided first series (ADR 0090
 * addendum).
 */
export async function whoAmI(
  storage: DeviceStorage,
  cookies: string,
  readMe: () => Promise<ApiResult<PlayerResponse | undefined>>,
  onPlayed?: () => void,
): Promise<WhoAmI> {
  if (!mayHavePlayer(storage, cookies)) return { kind: 'none' };
  const me = await readMe();
  if (me.ok) {
    const account = me.body?.account === true;
    if (account && me.body.played === true) onPlayed?.();
    rememberAccount(storage, account);
    if (!account) rememberGuest(storage, true);
    const progress = me.body?.progress;
    const known = progress === undefined ? {} : { progress };
    return account
      ? { kind: 'account', username: me.body.username ?? null, ...known }
      : { kind: 'guest', ...known };
  }
  // No session (it ended, or was never made here): nobody, and the cache says so too.
  if (me.kind === 'error' && me.status === 401) {
    const ended = hasGuest(storage) || hasAccount(storage);
    rememberGuest(storage, false);
    return ended ? { kind: 'none', ended: true } : { kind: 'none' };
  }
  return { kind: 'unknown' };
}
