// A knockout's finishing ability, seen through (ADR 0007 addendum of 2026-11-30). The sim ends a
// match on the tick its last hit lands, and a finished match never steps again, so every effect
// drawn from sim state (the Banshee's wail, Ra's flare, Poseidon's splash, the Kraken's crush)
// stopped on its first frame, under the knockout's freeze. Presentation only, never the sim:
//
// - The lead: when the hit that knocks a ball out comes from a ring sweeping out from its owner
//   (the wail, the flare), the knockout waits, at normal speed, until the ring reaches the ball
//   (at most MAX_LEAD_TICKS). The ball stays drawn as it was before the hit; then the knockout's
//   moment (its hit-stop, shards, slow-mo and result) plays as before. With reduced motion a ring
//   shows at its full reach at once, so there is no lead.
// - The run-on: after any knockout, the court's effects are drawn on a tick that keeps counting
//   with effect time (so it holds through the hit-stop and slows in the slow-mo), for up to
//   RUN_TICKS: long enough for every finishing effect to play out, then the court is still.
//
// Every ball's ability as a finishing blow is checked in `finish.slow.test.ts`.
import { TICK_MS } from '../app/fixed-step.ts';
import { WAIL_EVERY_TICKS } from '../sim/balls/banshee.ts';
import type { SimEvent, StepResult, WorldState } from '../sim/types.ts';
import { theme } from './theme.ts';
import { flareRingReach, wailRingRadius } from './rings.ts';

/** The longest a knockout waits for its finishing ring: tight, so the knockout still lands hard. */
export const MAX_LEAD_TICKS = 18;

/**
 * How long the court's effects run on after a knockout: the longest finishing effect drawn from
 * sim state (Ra's scorch smoke, raScorchTicks) plays to its end.
 */
export const RUN_TICKS = 50;

/** A ball's sweeping ring on `tick`: its radius from the ball's centre, or undefined for none. */
export type Sweep = (source: WorldState['balls'][number], tick: number) => number | undefined;

/** Where a sweeping ring set off: ticks since then on `tick`, or undefined for none. */
const sinceOf = (at: unknown, tick: number): number | undefined =>
  typeof at === 'number' && at >= 0 && at <= tick ? tick - at : undefined;

/**
 * The rings that sweep out from their owner after their hit has landed (the sim hits everything in
 * reach at once), by ball: their radius on a tick. Every other ability's finishing hit lands where
 * it is seen (a bump, a shot, a strike, a burst on the ball): see finish.slow.test.ts.
 */
export const SWEEPS: Readonly<Record<string, Sweep>> = {
  banshee: (source, tick) => {
    // Its state names its next wail: the last one was WAIL_EVERY_TICKS before it.
    const next = source.abilityState['nextWailTick'];
    const since = typeof next === 'number' ? sinceOf(next - WAIL_EVERY_TICKS, tick) : undefined;
    return since === undefined ? undefined : wailRingRadius(source.radius, since, false);
  },
  ra: (source, tick) => {
    const since = sinceOf(source.abilityState['flaredAt'], tick);
    return since === undefined ? undefined : flareRingReach(source.radius, since, false);
  },
};

/** Whether `result` ended its match by knockout. */
export const isKnockoutEnd = (result: StepResult): boolean =>
  result.events.some((event) => event.type === 'matchEnded' && event.reason === 'knockout');

/**
 * Ticks the knockout in `result` waits for the ring that dealt it to reach the ball (0 for none):
 * for each ball knocked out by a sweeping ring, the first tick its edge is inside the ring.
 */
export function leadTicksOf(result: StepResult, reducedMotion: boolean): number {
  if (reducedMotion || !isKnockoutEnd(result)) return 0;
  const { world, events } = result;
  const defeated = new Set(
    events.flatMap((event) => (event.type === 'ballDefeated' ? [event.ballId] : [])),
  );
  let lead = 0;
  for (const event of events) {
    if (event.type !== 'damage' || event.via === undefined || !defeated.has(event.targetId)) {
      continue;
    }
    const source = world.balls.find((ball) => ball.id === event.sourceId);
    const victim = world.balls.find((ball) => ball.id === event.targetId);
    const sweep = source === undefined ? undefined : SWEEPS[source.definitionId];
    if (source === undefined || victim === undefined || sweep === undefined) continue;
    const dx = victim.position.x - source.position.x;
    const dy = victim.position.y - source.position.y;
    const edge = Math.sqrt(dx * dx + dy * dy) - victim.radius;
    let ticks = 0;
    while (ticks < MAX_LEAD_TICKS && (sweep(source, world.tick + ticks) ?? Infinity) < edge) {
      ticks += 1;
    }
    lead = Math.max(lead, ticks);
  }
  return lead;
}

/** The lead in effect milliseconds (played at normal speed, so real ones at 1×). */
export const leadMsOf = (result: StepResult, reducedMotion: boolean): number =>
  leadTicksOf(result, reducedMotion) * TICK_MS;

/** A knockout as the court shows it while its effects run on. */
export interface Finish {
  /** The match's last tick. */
  readonly endTick: number;
  /** Effect time at that tick. */
  readonly endMs: number;
  /** Effect time when the knockout's moment plays: after the lead. */
  readonly landMs: number;
  /** Each knocked-out ball's health before the hit, shown until the knockout's moment. */
  readonly before: ReadonlyMap<string, number>;
}

/** The finish of `result` at effect time `nowMs` with `leadMs` of lead, or none for no knockout. */
export function finishOf(
  previous: WorldState,
  result: StepResult,
  nowMs: number,
  leadMs: number,
): Finish | undefined {
  if (!isKnockoutEnd(result)) return undefined;
  const before = new Map<string, number>();
  for (const event of result.events) {
    if (event.type !== 'ballDefeated') continue;
    const was = previous.balls.find((ball) => ball.id === event.ballId)?.health;
    if (was !== undefined && was > 0) before.set(event.ballId, was);
  }
  return { endTick: result.world.tick, endMs: nowMs, landMs: nowMs + leadMs, before };
}

/** The tick the court's effects are drawn on at effect time `nowMs`: counting on for RUN_TICKS. */
export function finishTick(finish: Finish, nowMs: number): number {
  const ran = Math.floor(Math.max(0, nowMs - finish.endMs) / TICK_MS + 1e-9);
  return finish.endTick + Math.min(RUN_TICKS, ran);
}

/**
 * `world` (the finished match) as drawn at effect time `nowMs`: on its running-on tick, and before
 * the knockout's moment with each knocked-out ball still standing on its health before the hit.
 */
export function finishedWorld(world: WorldState, finish: Finish, nowMs: number): WorldState {
  const tick = finishTick(finish, nowMs);
  const landed = nowMs >= finish.landMs;
  if (landed && tick === world.tick) return world;
  return {
    ...world,
    tick,
    balls: landed
      ? world.balls
      : world.balls.map((ball) => {
          const health = finish.before.get(ball.id);
          return health === undefined ? ball : { ...ball, health };
        }),
  };
}

/** Whether the court still changes on `nowMs` (effects running on, or the lead before the moment). */
export const finishRunning = (finish: Finish, nowMs: number): boolean =>
  nowMs < finish.landMs || finishTick(finish, nowMs) < finish.endTick + RUN_TICKS;

/** The longest effect a finishing blow leaves drawn from sim state, checked against RUN_TICKS. */
export const LONGEST_FINISH_TICKS = Math.max(
  theme.bansheeWailTicks,
  theme.raFlareTicks,
  theme.raScorchTicks,
  theme.splashTicks,
  theme.waveDrainTicks,
  theme.hydraBurstTicks,
);

/** The knockout itself in a tick's events: heard with its moment, after any lead. */
export const isKnockoutPart = (event: SimEvent): boolean =>
  event.type === 'ballDefeated' || event.type === 'matchEnded';
