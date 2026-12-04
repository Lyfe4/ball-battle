// How a ball is drawn outside a fight (the Balls tab, the lineup picker, the draft, the marks and
// the matchup chart). Four balls show their full, ready look, chosen by the owner on staging
// (2026-12-04): the Storm's thunderhead with its bolt, the Berserker's rage, the Kraken's risen
// arms and the Sniper's whole crosshair and ring, which a fight's first tick draws part-way or not
// at all. Every other ball is drawn as it starts a fight, as icons always were. DOM-free: the
// tests read it in node.
import { MAX_RAGE } from '../sim/balls/berserker.ts';
import type { AbilityState, BallDefinition, BallState, WorldState } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';

/**
 * The tick a ready icon is drawn at: past every ball's start, so a cooldown that ends on it reads
 * as fully charged. Ready icons are drawn still (no tick-driven motion).
 */
export const ICON_TICK = 600;

/** Ready now: a cooldown that ends on the icon's tick reads as fully charged. */
const NOW = ICON_TICK;

/** The balls drawn ready, by id: each laid over the ball's starting ability state. */
export const READY_LOOKS: Readonly<Record<string, AbilityState>> = {
  // The thunderhead charged, its bolt showing.
  storm: { nextStrikeTick: NOW },
  // All the rage it holds: the cracks meet, white-hot.
  berserker: { rage: MAX_RAGE },
  // Its arms risen, ready to grab.
  kraken: { nextGrabTick: NOW },
  // Reloaded: the crosshair's ring whole.
  sniper: { nextChargeTick: NOW, charge: null },
};

/**
 * The world an icon draws: the ball heading up and to the right, and a second ball far up and to
 * the right that gives aiming designs (the Archer) a direction; it is never drawn. A ready ball is
 * in its ready look at the icon's tick, drawn `still`; every other is as the world starts.
 */
export function iconWorld(definition: BallDefinition): {
  readonly world: WorldState;
  readonly ball: BallState;
  readonly still: boolean;
} {
  const world = createWorld(0, [definition, definition]);
  const [self, other] = world.balls;
  if (self === undefined || other === undefined) throw new Error('A world of two balls has two');
  const ready = READY_LOOKS[definition.id];
  const ball: BallState = {
    ...self,
    ...(ready === undefined ? {} : { abilityState: { ...self.abilityState, ...ready } }),
    position: { x: 0, y: 0 },
    velocity: { x: 0.8, y: -0.6 },
  };
  const balls = [ball, { ...other, position: { x: 10_000, y: -7_500 } }];
  if (ready === undefined) return { world: { ...world, balls }, ball, still: false };
  return { world: { ...world, tick: ICON_TICK, balls }, ball, still: true };
}
