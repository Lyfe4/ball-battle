// A turned hit (balls4 round 3, the Trickster): one rule for every enemy ability hit. A ball whose
// definition declares `turnHitOf` is asked, before its defence, about each enemy ability hit about
// to land on it (a shot, a strike, a bomb, a skull, a wave, spikes, a poison tick). When it turns
// the hit, it and the attacker change places and the hit lands on the attacker instead, whole,
// through the attacker's own defence. A bump is never turned; neither is an unblockable hit (the
// Banshee's wail), and a turned hit is never turned again.
import { ARENA_SIZE } from './constants.ts';
import { getDefinition } from './definitions.ts';
import { sideOf } from './side.ts';
import type { BallState, DamageVia, DefinitionLookup, Vec2 } from './types.ts';

/** What a ball is asked about an ability hit that is about to land on it. */
export interface IncomingHit {
  readonly tick: number;
  /** What delivers it. */
  readonly via: DamageVia;
  /** The hit as it would land on this ball, before its defence. */
  readonly amount: number;
}

/** A ball turned a hit: it and the attacker changed places, and the hit went to the attacker. */
export interface HitTurnedEvent {
  readonly type: 'hitTurned';
  readonly tick: number;
  /** The ball that turned it. */
  readonly ballId: string;
  /** Whose hit it was; it now stands where the turning ball stood, and takes the hit. */
  readonly attackerId: string;
  readonly via: DamageVia;
  /** Where the turning ball stood (where the hit arrives), and where it went (the attacker's place). */
  readonly from: Vec2;
  readonly to: Vec2;
}

/**
 * The balls after `targetId` turns `attackerId`'s hit, and the event, or undefined when it doesn't
 * (no `turnHitOf`, not charged, a dead or allied attacker). The turning ball takes its new ability
 * state and the two change places; the caller then lands the hit on the attacker.
 */
export function turnHit(
  balls: readonly BallState[],
  targetId: string,
  attackerId: string,
  hit: IncomingHit,
  definitions: DefinitionLookup,
  /** Infinity where the caller has none (a damage action): the arena is always ARENA_SIZE. */
  arenaSize: number,
): { readonly balls: readonly BallState[]; readonly event: HitTurnedEvent } | undefined {
  const target = balls.find((ball) => ball.id === targetId);
  const attacker = balls.find((ball) => ball.id === attackerId);
  if (target === undefined || attacker === undefined || hit.amount <= 0) return undefined;
  if (attacker.health <= 0 || target.health <= 0 || sideOf(attacker) === sideOf(target)) {
    return undefined;
  }
  const state = getDefinition(definitions, target.definitionId).turnHitOf?.(target, hit);
  if (state === undefined) return undefined;
  const size = Number.isFinite(arenaSize) ? arenaSize : ARENA_SIZE;
  const [moved, swapped] = swapPlaces({ ...target, abilityState: state }, attacker, size);
  return {
    balls: balls.map((ball) =>
      ball.id === targetId ? moved : ball.id === attackerId ? swapped : ball,
    ),
    event: {
      type: 'hitTurned',
      tick: hit.tick,
      ballId: targetId,
      attackerId,
      via: hit.via,
      from: target.position,
      to: attacker.position,
    },
  };
}

/** The two balls after they change places, each keeping its own velocity, kept inside the arena by its own radius. */
export function swapPlaces(
  self: BallState,
  other: BallState,
  arenaSize: number,
): readonly [BallState, BallState] {
  const inside = (p: Vec2, r: number): Vec2 => ({
    x: Math.min(arenaSize - r, Math.max(r, p.x)),
    y: Math.min(arenaSize - r, Math.max(r, p.y)),
  });
  return [
    { ...self, position: inside(other.position, self.radius) },
    { ...other, position: inside(self.position, other.radius) },
  ];
}
