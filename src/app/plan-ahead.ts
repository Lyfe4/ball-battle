// The round pick's "Plan ahead: vs all theirs" fold (ADR 0106): open or closed, remembered on
// this device, so a player who looks ahead in a Best of 5 finds it open next round. Never chosen
// yet, it starts open where there is room (a desktop) and closed on a phone. Storage can be
// missing or throw (private windows, blocked site data): then the fold just starts as its default.

export const PLAN_AHEAD_STORAGE_KEY = 'ballbattle.planAhead';

/** Whether the fold starts open: as last left, else open on a desktop only. */
export function loadPlanAhead(storage: () => Pick<Storage, 'getItem'>, desktop: boolean): boolean {
  let kept: string | null = null;
  try {
    kept = storage().getItem(PLAN_AHEAD_STORAGE_KEY);
  } catch {
    // Not readable: the default.
  }
  return kept === 'open' ? true : kept === 'closed' ? false : desktop;
}

/** Remembers the fold as the player left it, if storage allows. */
export function savePlanAhead(storage: () => Pick<Storage, 'setItem'>, open: boolean): void {
  try {
    storage().setItem(PLAN_AHEAD_STORAGE_KEY, open ? 'open' : 'closed');
  } catch {
    // Not remembered this time; the fold still works for this visit.
  }
}
