// How a hit looks (ADR 0100 addendum, hit effects v3), read from one tick's events and the world a
// tick before, never written back (rule 4). Every ball that took damage flashes white, brighter and
// longer for a bigger hit: light under HIT_SOLID damage, solid under HIT_HEAVY, heavy from it. A
// bump squashes it on the side it was hit from, the dent on the touching side so the two balls
// visibly meet, and throws sparks in the hitter's colour off its far side, away from the hitter. A
// shot or a bite throws them the same way: out of the far side, from where its line of travel
// leaves the ball, on along that line. An area
// hit (a strike, a bomb, fire) only flashes and takes its chunk off the bar. Heavy hits, and every
// head-on bump, add a soft ring; a two-way head-on bump also flashes where the two balls meet.
// Pure: numbers and plain data in and out, no canvas. Drawn by draw-hits.ts, timed by effects.ts.
import { STANDARD_BALL_RADIUS } from '../sim/constants.ts';
import type { SimEvent, Vec2, WorldState } from '../sim/types.ts';
import { clamp01 } from './curves.ts';
import { keptOnCourt, throughBall, type SparkStart } from './spark-start.ts';

export { keptOnCourt, type SparkStart } from './spark-start.ts';

export type HitTier = 'light' | 'solid' | 'heavy';

/** Damage that makes a hit solid, and heavy. */
export const HIT_SOLID = 10;
export const HIT_HEAVY = 20;
/** A bump this direct (its damage event's `multiplier`) or more is head-on. */
export const HEAD_ON = 0.9;

/** Each tier: flash time and peak, squash, how many sparks, how fast and for how long. */
export const HIT_LOOK = {
  light: { flashMs: 110, flash: 0.55, squash: 0.09, sparks: 3, speed: 520, sparkMs: 200 },
  solid: { flashMs: 170, flash: 0.8, squash: 0.17, sparks: 5, speed: 700, sparkMs: 240 },
  heavy: { flashMs: 260, flash: 1, squash: 0.26, sparks: 8, speed: 860, sparkMs: 300 },
} as const;

/** A head-on bump's flash: this much brighter (to at most 1) and longer. */
const EMPHASIS_FLASH = 0.15;
const EMPHASIS_MS = 40;
/** The squash springs back over this, past round once, a little. */
export const SPRING_MS = 260;
/** The ring round a heavy or head-on hit, and the flash where a two-way head-on bump meets. */
export const RING_MS = 320;
export const MEET_MS = 130;
/** Sparks leave a bump from this far through the ball, in radii from the contact point. */
const FAR_SIDE = 1.9;

export const tierOf = (damage: number): HitTier =>
  damage >= HIT_HEAVY ? 'heavy' : damage >= HIT_SOLID ? 'solid' : 'light';

/** One ball's hit this tick. */
export interface Hit {
  readonly targetId: string;
  /** Whose hit it was (the first to deal damage this tick): the sparks wear its colour. */
  readonly sourceId: string;
  readonly tier: HitTier;
  /** A head-on bump: a slightly stronger flash and the ring, whatever the tier. */
  readonly emphasis: boolean;
  /** A bump's push, away from the hitter: the side it squashes from. Undefined for the rest. */
  readonly normal: Vec2 | undefined;
  /** Undefined for an area hit and a Jouster's lance (which shows its own, ADR 0077). */
  readonly spark: SparkStart | undefined;
  /** The ring: a heavy or head-on hit with a direction. */
  readonly ring: boolean;
  readonly seed: number;
}

/** A seed from a tick and a ball id, so each hit's sparks differ but a replay draws the same. */
function seedOf(tick: number, ballId: string): number {
  let hash = tick;
  for (let i = 0; i < ballId.length; i++) hash = Math.imul(hash, 31) + ballId.charCodeAt(i);
  return hash >>> 0;
}

/** 0 to 1, the same for the same seed and index. */
export function noise(seed: number, index: number): number {
  let h = Math.imul(seed ^ Math.imul(index + 1, 0x9e3779b1), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * This tick's hits, one per ball that took damage, and the points where a two-way head-on bump
 * met. `previous` (the world a tick before) gives a shot's way and a ball's size.
 */
export function hitsOf(
  events: readonly SimEvent[],
  previous?: WorldState,
): { hits: Hit[]; meets: Vec2[] } {
  const contacts = new Map<string, { point: Vec2; normal: Vec2 }>();
  const struck = new Map<string, SparkStart>();
  const ballAt = (id: string) => previous?.balls.find((ball) => ball.id === id);
  // A turned hit (ADR 0104) lands on the attacker, now standing where the shot struck: its sparks
  // leave the attacker, by the same line through the place it struck.
  const turnedTo = new Map<string, string>();
  for (const event of events) {
    if (event.type === 'hitTurned') turnedTo.set(event.ballId, event.attackerId);
  }
  for (const event of events) {
    if (event.type === 'collision' && event.phased !== true) {
      const [a, b] = event.ballIds;
      const { x, y } = event.normal;
      // The normal points from the first ball to the second: each is pushed away from the other.
      contacts.set(a, { point: event.point, normal: { x: 0 - x, y: 0 - y } });
      contacts.set(b, { point: event.point, normal: event.normal });
    }
    if (event.type === 'projectileHit' || event.type === 'minionHit') {
      const shot =
        event.type === 'projectileHit'
          ? previous?.projectiles.find((one) => one.id === event.projectileId)
          : previous?.minions.find((one) => one.id === event.minionId);
      const lands = turnedTo.get(event.targetId) ?? event.targetId;
      struck.set(lands, throughBall(event.point, shot, ballAt(event.targetId)));
    }
  }
  const dealt = new Map<
    string,
    { damage: number; sourceId: string; headOn: boolean; lance: boolean }
  >();
  const headOnFrom = new Set<string>();
  for (const event of events) {
    if (event.type !== 'damage' || event.amount <= 0) continue;
    const entry = dealt.get(event.targetId) ?? {
      damage: 0,
      sourceId: event.sourceId,
      headOn: false,
      lance: false,
    };
    entry.damage += event.amount;
    if (event.cause === 'contact') {
      if (event.times !== undefined) entry.lance = true;
      else if (event.multiplier >= HEAD_ON) {
        entry.headOn = true;
        headOnFrom.add(`${event.sourceId}>${event.targetId}`);
      }
    }
    dealt.set(event.targetId, entry);
  }
  const tick = events[0]?.tick ?? 0;
  const hits: Hit[] = [];
  for (const [targetId, { damage, sourceId, headOn, lance }] of dealt) {
    const tier = tierOf(damage);
    const contact = contacts.get(targetId);
    const radius = ballAt(targetId)?.radius ?? STANDARD_BALL_RADIUS;
    const emphasis = headOn && !lance;
    let spark: SparkStart | undefined;
    if (lance) spark = undefined;
    else if (contact !== undefined) {
      const { point, normal } = contact;
      const reach = radius * FAR_SIDE;
      spark = keptOnCourt({
        origin: { x: point.x + normal.x * reach, y: point.y + normal.y * reach },
        dir: normal,
      });
    } else spark = struck.get(targetId);
    hits.push({
      targetId,
      sourceId,
      tier,
      emphasis,
      normal: contact?.normal,
      spark,
      ring: spark !== undefined && (tier === 'heavy' || emphasis),
      seed: seedOf(tick, targetId),
    });
  }
  const meets: Vec2[] = [];
  for (const event of events) {
    if (event.type !== 'collision') continue;
    const [a, b] = event.ballIds;
    if (headOnFrom.has(`${a}>${b}`) && headOnFrom.has(`${b}>${a}`)) meets.push(event.point);
  }
  return { hits, meets };
}

/** The flash, 0 to 1, `sinceMs` into a hit: it holds for its first third, then fades. */
export function hitFlash(hit: Pick<Hit, 'tier' | 'emphasis'>, sinceMs: number): number {
  const look = HIT_LOOK[hit.tier];
  const peak = Math.min(1, look.flash + (hit.emphasis ? EMPHASIS_FLASH : 0));
  const p = clamp01(sinceMs / (look.flashMs + (hit.emphasis ? EMPHASIS_MS : 0)));
  if (p >= 1) return 0;
  return peak * (p < 0.3 ? 1 : 1 - (p - 0.3) / 0.7);
}

/** The flash's whole length: the hit is over for the ball after this and its sparks. */
export const flashMsOf = (hit: Pick<Hit, 'tier' | 'emphasis'>): number =>
  HIT_LOOK[hit.tier].flashMs + (hit.emphasis ? EMPHASIS_MS : 0);

/** A bump's squash `sinceMs` in: scale along its push and across it, and `shift` (radii). */
export interface HitSquash {
  readonly normal: Vec2;
  readonly along: number;
  readonly across: number;
  /**
   * How far the ball's centre moves along the push, as a share of its radius: back towards the
   * hitter by as much as the squash takes off, so the touching side stays where it touched and
   * the far side gives.
   */
  readonly shift: number;
}

export function hitSquash(
  hit: Pick<Hit, 'tier' | 'normal'>,
  sinceMs: number,
): HitSquash | undefined {
  if (hit.normal === undefined) return undefined;
  const p = clamp01(sinceMs / SPRING_MS);
  if (p >= 1) return undefined;
  // A damped spring: squashed, a little past round, then settled.
  const amount = HIT_LOOK[hit.tier].squash * (1 - p) * (1 - p) * Math.cos(p * Math.PI * 1.6);
  return { normal: hit.normal, along: 1 - amount, across: 1 + amount * 0.45, shift: 0 - amount };
}

/** The bar's lost chunk: white while it holds, a little paler as it drains. */
export function ghostAlphaOf(sinceMs: number): number {
  return sinceMs < 90 ? 1 : sinceMs < 300 ? 0.92 : 0.75;
}

/** The pause a tick's heaviest hit asks for: none under HIT_HEAVY, then 60 to 95 ms. */
export function hitStopOf(heaviest: number): number {
  if (heaviest < HIT_HEAVY) return 0;
  return 60 + 35 * clamp01((heaviest - HIT_HEAVY) / 10);
}

/** A hit's sparks, `progress` 0 to 1 through their life. */
export interface SparkFrame {
  readonly spark: SparkStart;
  readonly tier: HitTier;
  /** The hitter: the sparks wear its colour. */
  readonly sourceId: string;
  readonly seed: number;
  readonly progress: number;
}

/** A ring round a ball that was hit hard or head-on, 0 to 1 through it. */
export interface RingFrame {
  readonly targetId: string;
  readonly progress: number;
}

/** Where a two-way head-on bump met, 0 to 1 through its flash. */
export interface MeetFrame {
  readonly point: Vec2;
  readonly progress: number;
}

export interface HitFrame {
  readonly sparks: readonly SparkFrame[];
  readonly rings: readonly RingFrame[];
  readonly meets: readonly MeetFrame[];
}

export const NO_HITS: HitFrame = { sparks: [], rings: [], meets: [] };

/** How far a spark has gone, 0 to 1: fast at first, settling. */
const travel = (p: number, still: boolean): number =>
  still ? 0.35 : 0.15 + (2 * p - p * p) * 0.85;

/** One hit's sparks as segments (head and tail), the same for the same seed. */
export function sparkSegments(frame: SparkFrame, still: boolean): [Vec2, Vec2][] {
  const look = HIT_LOOK[frame.tier];
  const { origin, dir } = frame.spark;
  const p = frame.progress;
  const base = Math.atan2(dir.y, dir.x);
  const tail = (frame.tier === 'heavy' ? 34 : 24) * (1 - p * 0.6);
  const segments: [Vec2, Vec2][] = [];
  for (let index = 0; index < look.sparks; index++) {
    const angle = base + (noise(frame.seed, index) - 0.5) * 1.6;
    const speed = look.speed * (0.7 + 0.5 * noise(frame.seed + 1, index));
    const reach = speed * (look.sparkMs / 1000) * travel(p, still);
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const head = { x: origin.x + ux * reach, y: origin.y + uy * reach };
    segments.push([{ x: head.x - ux * tail, y: head.y - uy * tail }, head]);
  }
  return segments;
}
