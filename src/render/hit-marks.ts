// Reading hits and misses (ADR 0100), on effect time: a bump's burst by how head-on it was (its
// damage event's `multiplier`) and, with `?direct`, a "Direct!" on a head-on one; a puff where a shot
// ended on a wall; the Sniper's laser held a beat after its shot. Read from sim events and the world
// a tick before (a shot's last place, a Sniper's locked aim), never written back (rule 4). Drawn by
// draw-hit-marks.ts.
import { DT } from '../sim/constants.ts';
import type { SimEvent, Vec2, WorldState } from '../sim/types.ts';
import { aimLineOf } from './aim-line.ts';
import { theme } from './theme.ts';

export type BurstKind = 'glance' | 'angled' | 'headOn';

/** A bump's burst: where, which way into the ball it hit, how head-on, and 0 to 1 through it. */
export interface BurstMark {
  readonly point: Vec2;
  /** Unit vector from the contact point into the ball that was hit. */
  readonly into: Vec2;
  readonly kind: BurstKind;
  readonly progress: number;
}

/** A "Direct!" over a head-on bump (only with `?direct`). */
export interface DirectMark {
  readonly point: Vec2;
  readonly progress: number;
}

/** A shot that ended on a wall: where, the wall's inward normal, whose shot, 0 to 1. */
export interface PuffMark {
  readonly point: Vec2;
  readonly normal: Vec2;
  readonly ownerId: string;
  readonly progress: number;
}

/** A Sniper's laser after its shot, fading. */
export interface TraceMark {
  readonly from: Vec2;
  readonly to: Vec2;
  readonly progress: number;
}

export interface HitMarkFrame {
  readonly bursts: readonly BurstMark[];
  readonly directs: readonly DirectMark[];
  readonly puffs: readonly PuffMark[];
  readonly traces: readonly TraceMark[];
}

export const NO_HIT_MARKS: HitMarkFrame = { bursts: [], directs: [], puffs: [], traces: [] };

/** How head-on a bump was, from its damage multiplier (cosine of its approach, 0.25 to 1). */
export function burstKindOf(multiplier: number): BurstKind {
  if (multiplier >= theme.burstHeadOn) return 'headOn';
  return multiplier >= theme.burstAngled ? 'angled' : 'glance';
}

export const burstMsOf = (kind: BurstKind): number =>
  kind === 'headOn'
    ? theme.burstHeadOnMs
    : kind === 'angled'
      ? theme.burstAngledMs
      : theme.burstGlanceMs;

type Pending<T> = Omit<T, 'progress'> & { readonly startMs: number };

/**
 * This tick's bumps: one burst per ball hit, at the contact point. A Jouster's lance (`times`)
 * shows its own splinters or sparks (lance-hits.ts), so it gets none, and a head-on bump beside a
 * lance gets no "Direct!": one label per hit.
 */
export function bumpsOf(events: readonly SimEvent[]): {
  bursts: Omit<BurstMark, 'progress'>[];
  directs: Omit<DirectMark, 'progress'>[];
} {
  const bursts: Omit<BurstMark, 'progress'>[] = [];
  const directs: Omit<DirectMark, 'progress'>[] = [];
  const lanced = new Set<string>();
  const pair = (a: string, b: string) => [a, b].sort().join('|');
  for (const event of events) {
    if (event.type === 'damage' && event.cause === 'contact' && event.times !== undefined) {
      lanced.add(pair(event.sourceId, event.targetId));
    }
  }
  const labelled = new Set<string>();
  for (const event of events) {
    if (event.type !== 'damage' || event.cause !== 'contact' || event.times !== undefined) continue;
    const { sourceId, targetId } = event;
    const contact = events.find(
      (other) =>
        other.type === 'collision' &&
        other.ballIds.includes(sourceId) &&
        other.ballIds.includes(targetId),
    );
    if (contact?.type !== 'collision') continue;
    // The normal points from the first ball to the second.
    const { x, y } = contact.normal;
    const into = contact.ballIds[1] === targetId ? { x, y } : { x: 0 - x, y: 0 - y };
    const kind = burstKindOf(event.multiplier);
    const point = {
      x: contact.point.x + into.x * theme.burstInset,
      y: contact.point.y + into.y * theme.burstInset,
    };
    bursts.push({ point, into, kind });
    const key = pair(sourceId, targetId);
    if (kind === 'headOn' && !lanced.has(key) && !labelled.has(key)) {
      labelled.add(key);
      directs.push({ point: contact.point });
    }
  }
  return { bursts, directs };
}

/** Where each shot that ended on a wall this tick met it, and the wall's inward normal. */
export function wallEndsOf(
  events: readonly SimEvent[],
  previous: WorldState,
): Omit<PuffMark, 'progress'>[] {
  const size = previous.arena.size;
  const ends: Omit<PuffMark, 'progress'>[] = [];
  for (const event of events) {
    if (event.type !== 'projectileExpired' || event.reason !== 'wall') continue;
    const shot = previous.projectiles.find((one) => one.id === event.projectileId);
    if (shot === undefined) continue;
    const clamp = (value: number) => Math.min(size, Math.max(0, value));
    const point = {
      x: clamp(shot.position.x + shot.velocity.x * DT),
      y: clamp(shot.position.y + shot.velocity.y * DT),
    };
    // The wall it met is the nearest one it was heading for.
    const walls = [
      { gap: point.x, normal: { x: 1, y: 0 }, heading: shot.velocity.x < 0 },
      { gap: size - point.x, normal: { x: -1, y: 0 }, heading: shot.velocity.x > 0 },
      { gap: point.y, normal: { x: 0, y: 1 }, heading: shot.velocity.y < 0 },
      { gap: size - point.y, normal: { x: 0, y: -1 }, heading: shot.velocity.y > 0 },
    ].filter((wall) => wall.heading);
    const wall = walls.sort((a, b) => a.gap - b.gap)[0];
    if (wall === undefined) continue;
    ends.push({ point, normal: wall.normal, ownerId: event.ownerId });
  }
  return ends;
}

/** The lasers that just fired: each Sniper's locked line a tick before its shot. */
export function firedLasersOf(
  events: readonly SimEvent[],
  previous: WorldState,
): Omit<TraceMark, 'progress'>[] {
  const traces: Omit<TraceMark, 'progress'>[] = [];
  for (const event of events) {
    if (event.type !== 'projectileFired') continue;
    const owner = previous.balls.find((ball) => ball.id === event.ownerId);
    const line =
      owner === undefined ? undefined : aimLineOf(owner, previous.tick, previous.arena.size);
    if (line !== undefined) traces.push({ from: line.from, to: line.to });
  }
  return traces;
}

export interface HitMarks {
  apply(events: readonly SimEvent[], previous: WorldState, nowMs: number): void;
  frame(nowMs: number): HitMarkFrame;
  isActive(nowMs: number): boolean;
  reset(): void;
}

/** `direct`: show "Direct!" on head-on bumps (`?direct`, off by default). */
export function createHitMarks(options: { readonly direct: boolean }): HitMarks {
  let bursts: Pending<BurstMark>[] = [];
  let directs: Pending<DirectMark>[] = [];
  let puffs: Pending<PuffMark>[] = [];
  let traces: Pending<TraceMark>[] = [];
  const at = (startMs: number, nowMs: number, ms: number) => Math.max(0, (nowMs - startMs) / ms);
  const live = <T extends { startMs: number }>(list: T[], nowMs: number, ms: (one: T) => number) =>
    list.filter((one) => at(one.startMs, nowMs, ms(one)) < 1);
  const burstMs = (one: Pending<BurstMark>) => burstMsOf(one.kind);
  const directMs = () => theme.directMs;
  const puffMs = () => theme.puffMs;
  const traceMs = () => theme.laserTraceMs;
  return {
    apply(events, previous, nowMs) {
      const bumps = bumpsOf(events);
      for (const burst of bumps.bursts) bursts.push({ ...burst, startMs: nowMs });
      if (options.direct) {
        for (const direct of bumps.directs) directs.push({ ...direct, startMs: nowMs });
      }
      for (const puff of wallEndsOf(events, previous)) puffs.push({ ...puff, startMs: nowMs });
      for (const trace of firedLasersOf(events, previous)) {
        traces.push({ ...trace, startMs: nowMs });
      }
      // Bounded however busy a match gets: the oldest go first.
      if (bursts.length > theme.burstCap) bursts = bursts.slice(-theme.burstCap);
      if (puffs.length > theme.puffCap) puffs = puffs.slice(-theme.puffCap);
    },
    frame(nowMs) {
      bursts = live(bursts, nowMs, burstMs);
      directs = live(directs, nowMs, directMs);
      puffs = live(puffs, nowMs, puffMs);
      traces = live(traces, nowMs, traceMs);
      return {
        bursts: bursts.map(({ startMs, ...one }) => ({
          ...one,
          progress: at(startMs, nowMs, burstMs({ ...one, startMs })),
        })),
        directs: directs.map(({ startMs, ...one }) => ({
          ...one,
          progress: at(startMs, nowMs, theme.directMs),
        })),
        puffs: puffs.map(({ startMs, ...one }) => ({
          ...one,
          progress: at(startMs, nowMs, theme.puffMs),
        })),
        traces: traces.map(({ startMs, ...one }) => ({
          ...one,
          progress: at(startMs, nowMs, theme.laserTraceMs),
        })),
      };
    },
    isActive(nowMs) {
      return (
        live(bursts, nowMs, burstMs).length > 0 ||
        live(directs, nowMs, directMs).length > 0 ||
        live(puffs, nowMs, puffMs).length > 0 ||
        live(traces, nowMs, traceMs).length > 0
      );
    },
    reset() {
      bursts = [];
      directs = [];
      puffs = [];
      traces = [];
    },
  };
}
