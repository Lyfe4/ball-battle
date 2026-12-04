// Every ball drawn outside a fight (2026-12-04), in the Balls tab, the lineup picker, the draft,
// the marks and the matchup chart, shows its full, ready look: what its ability looks like charged
// and ready to go, never part-way. A fight's first tick drew the Storm with no bolt, the Sniper's
// ring part-filled, the Archer's bow half drawn. Each ball names its look here, so a new ball
// chooses one (icon-look.test.ts fails on a ball with none). DOM-free: the tests read it in node.
import { MAX_RAGE } from '../sim/balls/berserker.ts';
import { CAPACITY } from '../sim/balls/battery.ts';
import { DROP_TICKS } from '../sim/balls/bomber.ts';
import { MOST_HEADS } from '../sim/balls/hydra.ts';
import { CHARGE_TICKS as RA_CHARGE_TICKS } from '../sim/balls/ra.ts';
import { MAX_STACKS } from '../sim/balls/speedster.ts';
import { MAX_RADIUS } from '../sim/balls/titan.ts';
import type { AbilityState, BallDefinition, BallState, WorldState } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';

/**
 * The tick an icon is drawn at: past every ball's start, so a state can say "charged since" (Ra
 * reads a negative start as not charging at all). Icons are drawn still (no tick-driven motion).
 */
export const ICON_TICK = 600;

export interface IconLook {
  /** Laid over the ball's starting ability state; none: its starting look is its ready one. */
  readonly abilityState?: AbilityState;
  /** Its radius in world units, for a ball that grows (the Titan, full grown). */
  readonly radius?: number;
}

/** Ready now: a cooldown that ends on the icon's tick reads as fully charged. */
const NOW = ICON_TICK;

/** Each ball's icon look, by id. `{}` where its look holds no charge, or its start is its ready look. */
export const ICON_LOOKS: Readonly<Record<string, IconLook>> = {
  brawler: {},
  // Every stack: the gauge full, the heart white.
  speedster: { abilityState: { stacks: MAX_STACKS } },
  // Sated: its fangs at rest.
  vampire: {},
  // The bow fully drawn.
  archer: { abilityState: { nextShotTick: NOW } },
  // The thunderhead charged, its bolt showing.
  storm: { abilityState: { nextStrikeTick: NOW } },
  frost: {},
  thorns: {},
  venom: {},
  // All the rage it holds: the cracks meet, white-hot.
  berserker: { abilityState: { rage: MAX_RAGE } },
  // Reloaded: the crosshair's ring whole.
  sniper: { abilityState: { nextChargeTick: NOW, charge: null } },
  hunter: {},
  // Ready to strike (no jolt: that is the strike).
  quake: {},
  // Its magnet's tips at rest (pulling is the act).
  magnet: {},
  // Solid (phasing is the act).
  ghost: {},
  // A whole skull ready in its hood.
  necromancer: { abilityState: { nextSummonTick: NOW } },
  // Wound and running.
  chrono: {},
  // Full grown.
  titan: { radius: MAX_RADIUS },
  tortoise: {},
  inferno: {},
  // Charged: every ray hot, the halo lit.
  ra: { abilityState: { calmFrom: NOW - RA_CHARGE_TICKS, flaredAt: -1 } },
  // In hand.
  boomerang: {},
  // A whole fuse.
  bomber: { abilityState: { nextDropTick: NOW + DROP_TICKS } },
  // Its shield planted.
  spartan: { abilityState: { phase: 0, raised: true } },
  // Open.
  bloom: {},
  hex: {},
  spider: {},
  // Full.
  battery: { abilityState: { stored: CAPACITY } },
  // Whole.
  slime: {},
  // Every head grown.
  hydra: { abilityState: { grown: MOST_HEADS, grewAt: -1 } },
  balloon: {},
  // Breath drawn, ready to wail.
  banshee: { abilityState: { nextWailTick: NOW } },
  // Its arms risen, ready to grab.
  kraken: { abilityState: { nextGrabTick: NOW } },
  // The sea at the brim.
  poseidon: { abilityState: { nextWave: NOW } },
  // Its pool clear, the copy ready.
  mirage: {},
  // Its lance lowered, ready to charge.
  jouster: { abilityState: { nextCharge: NOW, chargeEnds: 0, charging: false } },
};

/**
 * The world an icon draws: the ball at the icon's tick in its ready look, heading up and to the
 * right, and a second ball far up and to the right that gives aiming designs (the Archer) a
 * direction; it is never drawn.
 */
export function iconWorld(definition: BallDefinition): {
  readonly world: WorldState;
  readonly ball: BallState;
} {
  const world = createWorld(0, [definition, definition]);
  const [self, other] = world.balls;
  if (self === undefined || other === undefined) throw new Error('A world of two balls has two');
  const look = ICON_LOOKS[definition.id] ?? {};
  const ball: BallState = {
    ...self,
    abilityState: { ...self.abilityState, ...look.abilityState },
    radius: look.radius ?? self.radius,
    position: { x: 0, y: 0 },
    velocity: { x: 0.8, y: -0.6 },
  };
  const balls = [ball, { ...other, position: { x: 10_000, y: -7_500 } }];
  return { world: { ...world, tick: ICON_TICK, balls }, ball };
}
