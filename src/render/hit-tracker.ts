// Keeps each ball's last hit and the hits' sparks, rings and meeting flashes over effect time
// (hits.ts, ADR 0100 addendum on hit effects v3), for effects.ts. Render layer only: it reads
// the hits found in sim events and never touches the simulation.
import type { SimEvent, WorldState } from '../sim/types.ts';
import {
  flashMsOf,
  ghostAlphaOf,
  hitFlash,
  hitsOf,
  hitSquash,
  HIT_LOOK,
  MEET_MS,
  NO_HITS,
  RING_MS,
  SPRING_MS,
  type Hit,
  type HitFrame,
  type MeetFrame,
  type SparkFrame,
} from './hits.ts';

/** At most this many hits' sparks alive, and rings and meeting flashes. */
export const HIT_CAP = 8;
export const RING_CAP = 6;

export interface HitTracker {
  readonly apply: (events: readonly SimEvent[], nowMs: number, previous?: WorldState) => void;
  readonly flash: (ballId: string, nowMs: number) => number;
  readonly squash: (ballId: string, nowMs: number) => ReturnType<typeof hitSquash>;
  readonly ghostAlpha: (ballId: string, nowMs: number) => number;
  readonly frame: (nowMs: number) => HitFrame;
  readonly active: (nowMs: number) => boolean;
  readonly reset: () => void;
}

export function createHitTracker(): HitTracker {
  /** Each ball's last hit, and when. */
  const lastHits = new Map<string, { hit: Hit; startMs: number }>();
  let sparkSets: (Omit<SparkFrame, 'progress'> & { readonly startMs: number })[] = [];
  let rings: { readonly targetId: string; readonly startMs: number }[] = [];
  let meets: (Omit<MeetFrame, 'progress'> & { readonly startMs: number })[] = [];
  const sparkMs = (set: { tier: keyof typeof HIT_LOOK }) => HIT_LOOK[set.tier].sparkMs;
  const since = (ballId: string, nowMs: number) => {
    const entry = lastHits.get(ballId);
    return entry === undefined ? undefined : { hit: entry.hit, ms: nowMs - entry.startMs };
  };

  return {
    apply: (events, nowMs, previous) => {
      const found = hitsOf(events, previous);
      for (const hit of found.hits) {
        lastHits.set(hit.targetId, { hit, startMs: nowMs });
        if (hit.spark !== undefined) {
          const { spark, tier, sourceId, seed } = hit;
          sparkSets.push({ spark, tier, sourceId, seed, startMs: nowMs });
        }
        if (hit.ring) rings.push({ targetId: hit.targetId, startMs: nowMs });
      }
      for (const point of found.meets) meets.push({ point, startMs: nowMs });
      // Bounded however busy a match gets (a Hydra's heads, a Slime's halves): oldest go first.
      if (sparkSets.length > HIT_CAP) sparkSets = sparkSets.slice(-HIT_CAP);
      if (rings.length > RING_CAP) rings = rings.slice(-RING_CAP);
      if (meets.length > RING_CAP) meets = meets.slice(-RING_CAP);
    },
    flash: (ballId, nowMs) => {
      const last = since(ballId, nowMs);
      return last === undefined ? 0 : hitFlash(last.hit, last.ms);
    },
    squash: (ballId, nowMs) => {
      const last = since(ballId, nowMs);
      return last === undefined ? undefined : hitSquash(last.hit, last.ms);
    },
    ghostAlpha: (ballId, nowMs) => {
      return ghostAlphaOf(since(ballId, nowMs)?.ms ?? Infinity);
    },
    frame: (nowMs) => {
      // Drop what has finished, so the lists never grow over a long match.
      sparkSets = sparkSets.filter((set) => nowMs - set.startMs < sparkMs(set));
      rings = rings.filter(({ startMs }) => nowMs - startMs < RING_MS);
      meets = meets.filter(({ startMs }) => nowMs - startMs < MEET_MS);
      if (sparkSets.length === 0 && rings.length === 0 && meets.length === 0) return NO_HITS;
      return {
        sparks: sparkSets.map(({ startMs, ...set }) => ({
          ...set,
          progress: (nowMs - startMs) / sparkMs(set),
        })),
        rings: rings.map(({ targetId, startMs }) => ({
          targetId,
          progress: (nowMs - startMs) / RING_MS,
        })),
        meets: meets.map(({ point, startMs }) => ({
          point,
          progress: (nowMs - startMs) / MEET_MS,
        })),
      };
    },
    active: (nowMs) => {
      return (
        sparkSets.some((set) => nowMs - set.startMs < sparkMs(set)) ||
        rings.some(({ startMs }) => nowMs - startMs < RING_MS) ||
        meets.some(({ startMs }) => nowMs - startMs < MEET_MS) ||
        [...lastHits.values()].some(
          ({ hit, startMs }) => nowMs - startMs < Math.max(flashMsOf(hit), SPRING_MS),
        )
      );
    },
    reset: () => {
      lastHits.clear();
      sparkSets = [];
      rings = [];
      meets = [];
    },
  };
}
