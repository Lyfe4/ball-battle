// Pure geometry for drawing zones and strikes; no canvas, so it can be unit tested.
import { createStream, deriveSeed } from '../sim/rng.ts';
import type { Vec2 } from '../sim/types.ts';
import { theme } from './theme.ts';
import { clamp01 } from './curves.ts';

/**
 * A stable integer for a zone id: the number in "zone-<n>", or a string hash for anything else.
 * Ids come from the world's counter, so a replay gives every zone the same number.
 */
export function idNumber(zoneId: string): number {
  const match = /^zone-(\d+)$/.exec(zoneId);
  if (match?.[1] !== undefined) return Number(match[1]);
  let hash = 0;
  for (let i = 0; i < zoneId.length; i++) hash = Math.imul(hash, 31) + zoneId.charCodeAt(i);
  return hash >>> 0;
}

/**
 * The jagged path of a lightning bolt from the top of the arena down to `target`, in world units.
 * Random-looking but derived only from the zone id, so a replay draws the same bolt (ADR 0006).
 * The renderer may use randomness; it just never uses Math.random here, so frames stay stable.
 */
export function boltPoints(zoneId: string, target: Vec2): readonly Vec2[] {
  const random = createStream(deriveSeed([idNumber(zoneId)]));
  const segments = theme.boltSegments;
  const points: Vec2[] = [];
  for (let i = 0; i <= segments; i++) {
    const along = i / segments;
    // Jitter shrinks to nothing at the end, so the bolt lands exactly on the target.
    const jitter = i === segments ? 0 : (random() * 2 - 1) * theme.boltJitter * (1 - along * 0.5);
    points.push({ x: target.x + jitter, y: target.y * along });
  }
  return points;
}

/** How far a zone is from striking: 0 when it appears, 1 on its strike tick. */
export function strikeProgress(
  zone: Readonly<{ spawnTick: number; strikeTick: number }>,
  tick: number,
): number {
  const span = zone.strikeTick - zone.spawnTick;
  if (span <= 0) return 1;
  return clamp01((tick - zone.spawnTick) / span);
}

/** How a lasting zone (the Inferno's burning patch, ADR 0034) looks on a tick. */
export interface BurnLook {
  /** 0 to 1 while it catches (before its first burn); 1 once it burns. */
  readonly caught: number;
  /** How much life it has left once it burns: 1 at its first burn, down to 0 at its end. */
  readonly life: number;
  /** 1 on the tick it burns, fading to 0 over `glowTicks`: the burn you can see land. */
  readonly glow: number;
}

/** A lasting zone's look on `tick`, from its state alone. */
export function burnLook(
  zone: Readonly<{
    spawnTick: number;
    strikeTick: number;
    endTick?: number;
    pulseEveryTicks?: number;
  }>,
  tick: number,
  glowTicks: number,
): BurnLook {
  const end = zone.endTick ?? zone.strikeTick;
  const every = zone.pulseEveryTicks ?? 1;
  if (tick < zone.strikeTick) return { caught: strikeProgress(zone, tick), life: 1, glow: 0 };
  const span = end - zone.strikeTick;
  const life = span <= 0 ? 0 : Math.max(0, (end - tick) / span);
  const since = (tick - zone.strikeTick) % every;
  return { caught: 1, life, glow: Math.max(0, 1 - since / glowTicks) };
}

/** The Quake's charge rings: each one's share of the radius as it starts, all reaching the centre on the strike. */
export const QUAKE_RINGS = [1, 0.7, 0.4] as const;
/** The rings' alpha as the charge starts; it brightens to 0.9 on the strike. */
export const QUAKE_RING_ALPHA = 0.3;
/** The heave starts this share of the way out and sweeps to the zone's edge as it fades. */
export const HEAVE_START = 0.35;

/**
 * The charge's three rings at `progress` (0 when the zone appears, 1 on its strike), as shares of
 * the radius: each shrinks from its start to the centre, all three reaching it together. With
 * reduced motion they hold their places (and only brighten, quakeRingAlpha).
 */
export function quakeRingsOf(progress: number, still: boolean): readonly number[] {
  return QUAKE_RINGS.map((start) => (still ? start : start * (1 - progress)));
}

/** The rings' alpha at `progress`: they brighten as the strike nears. */
export const quakeRingAlpha = (progress: number): number =>
  QUAKE_RING_ALPHA + (0.9 - QUAKE_RING_ALPHA) * progress;

/** How far out the heave's outer edge is, as a share of the radius: it sweeps out as it fades. */
export function heaveReachOf(strength: number, still: boolean): number {
  return still ? 1 : HEAVE_START + (1 - HEAVE_START) * (1 - strength);
}
