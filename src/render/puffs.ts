// Puffs on the court (ADR 0105), on effect time: a Pirate's broadside smoke from the exact point
// each cannonball left the ship (its `projectileFired` event), a Trickster's swap from where it
// stood to where the attacker stood (its `hitTurned` event), and a Mole's earth thrown up where it
// burst out of the ground (read from consecutive worlds, as a web's snap is: a burst is ability
// state, not an event). Render-only: it reads the sim and never touches it. DOM-free, so it is
// tested in node; draw-puffs.ts draws it.
import type { SimEvent, Vec2, WorldState } from '../sim/types.ts';
import { theme } from './theme.ts';

/** A broadside's smoke: where the cannonball left, the unit way it flew, 0 to 1. */
export interface CannonPuff {
  readonly point: Vec2;
  readonly way: Vec2;
  readonly progress: number;
}

/** A turned hit's swap: where the Trickster stood (the attacker now) and where it went, 0 to 1. */
export interface SwapPuff {
  readonly from: Vec2;
  readonly to: Vec2;
  readonly progress: number;
}

/** A Mole bursting up: where it came out of the ground, 0 to 1. */
export interface EarthPuff {
  readonly point: Vec2;
  readonly progress: number;
}

export interface PuffFrame {
  readonly cannons: readonly CannonPuff[];
  readonly swaps: readonly SwapPuff[];
  readonly earth: readonly EarthPuff[];
}

export const NO_PUFFS: PuffFrame = { cannons: [], swaps: [], earth: [] };

/** This tick's cannonballs fired by a Pirate: where each left the ship, and its way. */
export function cannonsFired(
  events: readonly SimEvent[],
  next: WorldState,
): Omit<CannonPuff, 'progress'>[] {
  const fired: Omit<CannonPuff, 'progress'>[] = [];
  for (const event of events) {
    if (event.type !== 'projectileFired') continue;
    const owner = next.balls.find((ball) => ball.id === event.ownerId);
    if (owner?.definitionId !== 'pirate') continue;
    const { x, y } = event.velocity;
    const length = Math.sqrt(x * x + y * y) || 1;
    fired.push({ point: event.position, way: { x: x / length, y: y / length } });
  }
  return fired;
}

/** This tick's turned hits: each swap, from the turning ball's place to the attacker's. */
export function swapsMade(events: readonly SimEvent[]): Omit<SwapPuff, 'progress'>[] {
  return events.flatMap((event) =>
    event.type === 'hitTurned' ? [{ from: event.from, to: event.to }] : [],
  );
}

/** Moles that came up between two worlds, where each burst out (its place on the burst tick). */
export function moleBursts(previous: WorldState, next: WorldState): Omit<EarthPuff, 'progress'>[] {
  const bursts: Omit<EarthPuff, 'progress'>[] = [];
  for (const ball of next.balls) {
    if (ball.definitionId !== 'mole' || ball.abilityState['burstAt'] !== next.tick) continue;
    const before = previous.balls.find((other) => other.id === ball.id);
    if (before?.abilityState['digging'] !== true) continue;
    bursts.push({ point: ball.position });
  }
  return bursts;
}

export interface Puffs {
  apply(events: readonly SimEvent[], previous: WorldState, next: WorldState, nowMs: number): void;
  frame(nowMs: number): PuffFrame;
  isActive(nowMs: number): boolean;
  reset(): void;
}

type Timed<T> = Omit<T, 'progress'> & { readonly startMs: number };

/** The moments still showing at `nowMs`, each with its progress (0 to 1). */
function showing<T>(list: readonly Timed<T>[], nowMs: number, durationMs: number): Timed<T>[] {
  return list.filter(({ startMs }) => (nowMs - startMs) / durationMs < 1);
}

function withProgress<T>(list: readonly Timed<T>[], nowMs: number, durationMs: number): T[] {
  return list.map(
    ({ startMs, ...rest }) =>
      ({ ...rest, progress: Math.max(0, (nowMs - startMs) / durationMs) }) as T,
  );
}

export function createPuffs(): Puffs {
  let cannons: Timed<CannonPuff>[] = [];
  let swaps: Timed<SwapPuff>[] = [];
  let earth: Timed<EarthPuff>[] = [];
  const prune = (nowMs: number) => {
    cannons = showing(cannons, nowMs, theme.cannonSmokeMs);
    swaps = showing(swaps, nowMs, theme.swapMs);
    earth = showing(earth, nowMs, theme.earthMs);
  };
  return {
    apply(events, previous, next, nowMs) {
      for (const puff of cannonsFired(events, next)) cannons.push({ ...puff, startMs: nowMs });
      for (const puff of swapsMade(events)) swaps.push({ ...puff, startMs: nowMs });
      for (const puff of moleBursts(previous, next)) earth.push({ ...puff, startMs: nowMs });
    },
    frame(nowMs) {
      prune(nowMs);
      return {
        cannons: withProgress<CannonPuff>(cannons, nowMs, theme.cannonSmokeMs),
        swaps: withProgress<SwapPuff>(swaps, nowMs, theme.swapMs),
        earth: withProgress<EarthPuff>(earth, nowMs, theme.earthMs),
      };
    },
    isActive(nowMs) {
      prune(nowMs);
      return cannons.length + swaps.length + earth.length > 0;
    },
    reset() {
      cannons = [];
      swaps = [];
      earth = [];
    },
  };
}
