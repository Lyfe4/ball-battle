// The style guide's tiles: every ball in each ability state, then every status ring. One
// section per ball design; a new ball adds its section here.
import { COOLDOWN_TICKS as ARCHER_COOLDOWN } from '../sim/balls/archer.ts';
import { CHARGE_TICKS, COOLDOWN_TICKS } from '../sim/balls/sniper.ts';
import { COOLDOWN_TICKS as STORM_COOLDOWN } from '../sim/balls/storm.ts';
import type { StatusKind } from '../sim/status.ts';
import type { AbilityState, BallState, Vec2 } from '../sim/types.ts';
import { BATCH_THREE_AND_FOUR } from './sections-late.ts';
import { BATCH_FIVE } from './sections-batch-5.ts';
import { BATCH_SIX } from './sections-batch-6.ts';
import { BATCH_SEVEN } from './sections-batch-7.ts';
import { BATCH_EIGHT } from './sections-batch-8.ts';
import { BATCH_NINE } from './sections-batch-9.ts';
import { BATCH_TEN } from './sections-batch-10.ts';
import { BATCH_ELEVEN } from './sections-batch-11.ts';
import { TICK } from './tick.ts';

export { TICK };

export interface Tile {
  readonly label: string;
  readonly id: string;
  readonly abilityState?: AbilityState;
  /** Its radius in world units, for a ball that grows (the Titan); its definition's otherwise. */
  readonly radius?: number;
  /** Where the ball is heading (Speedster) or where its enemy is (Archer). */
  readonly toward?: Vec2;
  readonly repeat?: boolean;
  readonly defeated?: boolean;
  /** Health as a share of max; full by default. */
  readonly health?: number;
  readonly heal?: number;
  /** The heal's size as a share of max health (ADR 0028); 0.15 or more is a full-size pulse. */
  readonly healShare?: number;
  readonly flash?: number;
  /** A hit just glanced off its defence (the glance ring), 1 down to 0. */
  readonly glance?: number;
  /** How far through the Tortoise's duck into its shell (tortoise-duck.ts), 0 to 1. */
  readonly duck?: number;
  /** Statuses (ADR 0009, 0012), drawn with their rings, as in a match. */
  readonly statuses?: readonly StatusKind[];
  /** One of its own minions in play, off the tile (a Necromancer whose skull is out). */
  readonly minionOut?: boolean;
  /** Drawn as with reduced motion: a design's own movement holds still. */
  readonly still?: boolean;
  /** Drawn this many ticks after the guide's usual tick (a ball whose look follows the clock). */
  readonly ticksOn?: number;
}

/** Ability state for a cooldown ball `charge` of the way to its next shot or strike. */
export const charged = (key: string, cooldown: number, charge: number): AbilityState => ({
  [key]: TICK + Math.round((1 - charge) * cooldown),
});

export const right: Vec2 = { x: 1, y: 0 };

/** A Sniper locked on along `aim`, `charge` of the way to its shot (the laser shows in the tile). */
const locked = (aim: Vec2, charge: number): AbilityState => ({
  nextChargeTick: 0,
  charge: { fireTick: TICK + Math.round((1 - charge) * CHARGE_TICKS), aim: { x: aim.x, y: aim.y } },
});
/** A Sniper `share` of the way through its reload (its last shot `share` × 1.75 s ago). */
const reloading = (share: number): AbilityState => ({
  nextChargeTick: TICK + Math.round((1 - share) * COOLDOWN_TICKS),
  charge: null,
});
const upRight: Vec2 = { x: 0.8, y: -0.6 };
const downLeft: Vec2 = { x: -0.6, y: 0.8 };

export const SECTIONS: readonly (readonly [string, readonly Tile[]])[] = [
  [
    'Brawler: hits hard, no tricks',
    [
      { label: 'idle', id: 'brawler' },
      { label: 'hit flash', id: 'brawler', flash: 0.6 },
      { label: 'mirror B', id: 'brawler', repeat: true },
      { label: 'defeated', id: 'brawler', defeated: true },
    ],
  ],
  [
    'Speedster: a dart facing its travel, wrapped by a five-bar gauge, one bar lit per stack; five bars at every size (ADR 0071)',
    [
      ...[0, 1, 2, 3, 4, 5].map((stacks): Tile => ({
        label: `${stacks} stacks`,
        id: 'speedster',
        abilityState: { stacks },
        toward: upRight,
      })),
      {
        label: 'mirror B, 3',
        id: 'speedster',
        abilityState: { stacks: 3 },
        toward: right,
        repeat: true,
      },
    ],
  ],
  [
    'Vampire: collar and fangs; the fangs lengthen with its thirst (how much of a full bump it could drink back), dripping once a whole bump would go back in; the collar edge flushes as the heal pulse shows (ADR 0072)',
    [
      { label: 'sated (full health)', id: 'vampire' },
      { label: 'thirsty (32 of 39)', id: 'vampire', health: 32 / 39 },
      { label: 'parched (18 or less)', id: 'vampire', health: 15 / 39 },
      { label: 'healing', id: 'vampire', heal: 0.8, healShare: 0.15, health: 30 / 39 },
      { label: 'heal fading', id: 'vampire', heal: 0.3, healShare: 0.15 },
      { label: 'mirror B', id: 'vampire', repeat: true },
    ],
  ],
  [
    'Archer: bow faces its target and draws back as the shot charges',
    [
      ...[0, 0.5, 1].map((charge): Tile => ({
        label: charge === 0 ? 'calling (charge 0%)' : `charge ${charge * 100}%`,
        id: 'archer',
        abilityState: charged('nextShotTick', ARCHER_COOLDOWN, charge),
        toward: right,
      })),
      {
        label: 'aiming down-left, 70%',
        id: 'archer',
        abilityState: charged('nextShotTick', ARCHER_COOLDOWN, 0.7),
        toward: downLeft,
      },
      {
        label: 'mirror B, 50%',
        id: 'archer',
        abilityState: charged('nextShotTick', ARCHER_COOLDOWN, 0.5),
        toward: right,
        repeat: true,
      },
    ],
  ],
  [
    'Storm: a thunderhead that lights up white as it calls a strike, then darkens as the next charges, sparks crackling in it and its bolt showing at the end (ADR 0100 addendum)',
    [
      ...[0, 0.5, 0.85, 1].map((charge): Tile => ({
        label: charge === 0 ? 'calling (charge 0%)' : `charge ${charge * 100}%`,
        id: 'storm',
        abilityState: charged('nextStrikeTick', STORM_COOLDOWN, charge),
      })),
      {
        label: 'mirror B, 50%',
        id: 'storm',
        abilityState: charged('nextStrikeTick', STORM_COOLDOWN, 0.5),
        repeat: true,
      },
    ],
  ],
  [
    'Frost: a snowflake, finer at full size and bolder at small size',
    [
      { label: 'idle', id: 'frost' },
      { label: 'hit flash', id: 'frost', flash: 0.6 },
      { label: 'mirror B', id: 'frost', repeat: true },
      { label: 'defeated', id: 'frost', defeated: true },
    ],
  ],
  [
    'Thorns: spikes break out of its edge, a dark spine in each; fewer, fatter spikes at small size (ADR 0071)',
    [
      { label: 'idle', id: 'thorns' },
      { label: 'hit flash', id: 'thorns', flash: 0.6 },
      { label: 'mirror B', id: 'thorns', repeat: true },
      { label: 'defeated', id: 'thorns', defeated: true },
    ],
  ],
  [
    'Venom: a poison drop; the shine drops at small size',
    [
      { label: 'idle', id: 'venom' },
      { label: 'hit flash', id: 'venom', flash: 0.6 },
      { label: 'mirror B', id: 'venom', repeat: true },
      { label: 'defeated', id: 'venom', defeated: true },
    ],
  ],
  [
    'Berserker: three seams, one cracking open per hit of rage, white-hot and joined when full; its next bump closes them (ADR 0071)',
    [
      ...[0, 1, 2, 3].map((rage): Tile => ({
        label: rage === 0 ? 'calm' : `rage ${rage}`,
        id: 'berserker',
        abilityState: { rage },
      })),
      { label: 'mirror B, rage 2', id: 'berserker', abilityState: { rage: 2 }, repeat: true },
    ],
  ],
  [
    'Sniper: a scope crosshair whose ring fills clockwise over its 1.75 s reload; on a lock it turns laser red and its arms close in as a laser runs to the wall; a muzzle flash as it fires (ADR 0100 addendum)',
    [
      { label: 'just fired', id: 'sniper', abilityState: reloading(0.02) },
      {
        label: 'just fired, reduced motion',
        id: 'sniper',
        abilityState: reloading(0.02),
        still: true,
      },
      { label: 'reloading', id: 'sniper', abilityState: reloading(0.4) },
      { label: 'nearly reloaded', id: 'sniper', abilityState: reloading(0.85) },
      { label: 'reloaded', id: 'sniper', abilityState: reloading(1) },
      { label: 'just locked', id: 'sniper', abilityState: locked(right, 0) },
      { label: 'about to fire', id: 'sniper', abilityState: locked(right, 1) },
      {
        label: 'locked, reduced motion',
        id: 'sniper',
        abilityState: locked(right, 1),
        still: true,
      },
      { label: 'locked down-left', id: 'sniper', abilityState: locked(downLeft, 0.5) },
      { label: 'mirror B', id: 'sniper', repeat: true },
    ],
  ],
  [
    'Quake: rock strata broken by a fault line; on each shockwave the strata jolt (its shockwaves below, ADR 0100 addendum)',
    [
      { label: 'idle', id: 'quake' },
      {
        label: 'shockwave strikes: the strata jolt',
        id: 'quake',
        abilityState: { readyTick: TICK },
      },
      { label: 'jolt swinging back', id: 'quake', abilityState: { readyTick: TICK - 2 } },
      {
        label: 'shockwave strikes, reduced motion: no jolt',
        id: 'quake',
        abilityState: { readyTick: TICK },
        still: true,
      },
      { label: 'hit flash', id: 'quake', flash: 0.6 },
      { label: 'mirror B', id: 'quake', repeat: true },
      { label: 'defeated', id: 'quake', defeated: true },
    ],
  ],
  ...BATCH_THREE_AND_FOUR,
  ...BATCH_FIVE,
  ...BATCH_SIX,
  ...BATCH_SEVEN,
  ...BATCH_EIGHT,
  ...BATCH_NINE,
  ...BATCH_TEN,
  ...BATCH_ELEVEN,
  [
    'Heals (ADR 0028): a green wash and a swelling ring, sized by the heal; any ball',
    [
      { label: 'big heal', id: 'vampire', heal: 0.75, healShare: 0.15 },
      { label: 'small heal', id: 'vampire', heal: 0.75, healShare: 0.03 },
      { label: 'another ball', id: 'brawler', heal: 0.75, healShare: 0.1 },
    ],
  ],
  [
    'Slowed (ADR 0012): a still ice ring with frost ticks; it cruises slower',
    [
      ...['brawler', 'speedster', 'vampire', 'archer', 'storm'].map((id): Tile => ({
        label: id,
        id,
        statuses: ['slowed'],
      })),
    ],
  ],
  [
    'Poisoned (ADR 0012, 0014): a still ring of dots, like drops; it takes poison ticks',
    [
      ...['brawler', 'speedster', 'vampire', 'thorns', 'frost'].map((id): Tile => ({
        label: id,
        id,
        statuses: ['poisoned'],
      })),
      { label: 'slowed + poisoned', id: 'storm', statuses: ['slowed', 'poisoned'] },
    ],
  ],
];

/**
 * A ball's ability state in the phone arena: mid-charge or mid-stack, so the designs show their
 * states rather than all sitting at rest.
 */
export function arenaAbilityState(ball: BallState): BallState['abilityState'] {
  switch (ball.definitionId) {
    case 'speedster':
      return { stacks: 3 };
    case 'berserker':
      return { rage: 2 };
    case 'battery':
      return { stored: 22 };
    case 'archer':
      return charged('nextShotTick', ARCHER_COOLDOWN, 0.6);
    case 'storm':
      return charged('nextStrikeTick', STORM_COOLDOWN, 0.6);
    case 'sniper':
      return locked(downLeft, 0.6);
    case 'magnet':
      return { nextPullTick: TICK + 100, pullUntilTick: TICK + 10 };
    case 'ghost':
      return { phase: 0, phased: true };
    default:
      return ball.abilityState;
  }
}
