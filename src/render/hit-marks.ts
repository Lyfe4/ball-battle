// Reading misses (ADR 0100), on effect time: a puff where a shot ended on a wall, and the Sniper's
// laser held a beat after its shot. Read from sim events and the world a tick before (a shot's last
// place, a Sniper's locked aim), never written back (rule 4). Drawn by draw-hit-marks.ts. A hit's
// own look (its flash, squash, sparks and ring) is hits.ts.
import { DT } from '../sim/constants.ts';
import type { SimEvent, Vec2, WorldState } from '../sim/types.ts';
import { aimLineOf } from './aim-line.ts';
import { theme } from './theme.ts';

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
  readonly puffs: readonly PuffMark[];
  readonly traces: readonly TraceMark[];
}

export const NO_HIT_MARKS: HitMarkFrame = { puffs: [], traces: [] };

type Pending<T> = Omit<T, 'progress'> & { readonly startMs: number };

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

export function createHitMarks(): HitMarks {
  let puffs: Pending<PuffMark>[] = [];
  let traces: Pending<TraceMark>[] = [];
  const at = (startMs: number, nowMs: number, ms: number) => Math.max(0, (nowMs - startMs) / ms);
  const live = <T extends { startMs: number }>(list: T[], nowMs: number, ms: number) =>
    list.filter((one) => at(one.startMs, nowMs, ms) < 1);
  return {
    apply(events, previous, nowMs) {
      for (const puff of wallEndsOf(events, previous)) puffs.push({ ...puff, startMs: nowMs });
      for (const trace of firedLasersOf(events, previous)) {
        traces.push({ ...trace, startMs: nowMs });
      }
      // Bounded however busy a match gets: the oldest go first.
      if (puffs.length > theme.puffCap) puffs = puffs.slice(-theme.puffCap);
    },
    frame(nowMs) {
      puffs = live(puffs, nowMs, theme.puffMs);
      traces = live(traces, nowMs, theme.laserTraceMs);
      return {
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
        live(puffs, nowMs, theme.puffMs).length > 0 ||
        live(traces, nowMs, theme.laserTraceMs).length > 0
      );
    },
    reset() {
      puffs = [];
      traces = [];
    },
  };
}
