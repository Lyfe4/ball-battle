// The one-time head-on tip (ADR 0100, ADR 0036's arena tips): the first big head-on bump a device
// sees teaches that a bump's damage follows its angle. Pure, so it is tested without a DOM; the
// arena's tips (arena-tips.ts) show it on the ball that was hit, once, while ability hints are on.
import type { DamageEvent, SimEvent } from '../sim/types.ts';

/** The once-per-device key of the head-on tip (ADR 0100): not a ball's, so no ball id. */
export const HEAD_ON_HINT = 'headOn';
/** The head-on tip's words; the glossary's Head-on says the same. */
export const HEAD_ON_SENTENCE =
  'Head-on: a bump does full damage dead on, down to a quarter at a glance.';
/** A bump this head-on (its damage multiplier) and this big is the one the tip waits for. */
export const HEAD_ON_MULTIPLIER = 0.9;
export const HEAD_ON_DAMAGE = 20;

/** The first big head-on bump this tick (never a Jouster's lance, whose ×3 says itself). */
export function headOnBumpOf(events: readonly SimEvent[]): DamageEvent | undefined {
  return events.find(
    (event): event is DamageEvent =>
      event.type === 'damage' &&
      event.cause === 'contact' &&
      event.times === undefined &&
      event.multiplier >= HEAD_ON_MULTIPLIER &&
      event.amount >= HEAD_ON_DAMAGE,
  );
}
