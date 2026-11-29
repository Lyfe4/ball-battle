import { STANDARD_BALL_RADIUS, TICK_RATE } from '../constants.ts';
import { defineBall } from '../define-ball.ts';
import { sideOf } from '../side.ts';
import type { AbilityAction, BallState, Vec2 } from '../types.ts';
import { secondsOf } from './how-it-works.ts';

export type PoseidonState = Readonly<{
  /** The tick of its next wave. */
  nextWave: number;
  /** The tick its last wave began (-WAVE_EVERY_TICKS before the first). */
  waveAt: number;
  /** The way the last wave sweeps: one axis, +1 or -1 (the other 0). */
  dirX: number;
  dirY: number;
  /** Balls the last wave has carried. */
  swept: readonly string[];
  /** Carried balls that have already crashed into the far wall. */
  crashed: readonly string[];
  /** The last crash: its tick (-1 before any) and where on the wall it hit. Read by its look only. */
  splashAt: number;
  splashX: number;
  splashY: number;
}>;

/** Its first wave, 1.5 s in. */
export const FIRST_WAVE_TICK = 90;
/** Ticks from one wave to the next (3 s). */
export const WAVE_EVERY_TICKS = 3 * TICK_RATE;
/** Ticks a wave takes to sweep from one wall to the other (0.6 s). */
export const WAVE_TICKS = 36;
/** How deep the wave is, in world units: a ball inside it is pushed every tick. */
export const WAVE_DEPTH = 150;
/** How hard the wave turns a standard ball toward the far wall each tick it is inside it. */
export const WAVE_PUSH = 0.35;
/** How long after a wave begins a ball it carried can still crash (2 s). */
export const CRASH_BY_TICKS = 2 * TICK_RATE;
/** What a crash deals: under the Battery's 15, so it is never stored. */
export const CRASH_DAMAGE = 14;
/** A ball whose edge is this close to the far wall, moving away from it, has just hit it. */
export const WALL_GAP = 20;

/**
 * How firmly a ball is carried next to a standard one: the square root of its lightness by width
 * (standard radius / its radius, at most 1). A grown Titan (r 90) is turned 0.75 as hard.
 */
export function lightnessOf(radius: number): number {
  const share = STANDARD_BALL_RADIUS / radius;
  return Math.sqrt(share > 1 ? 1 : share);
}

/** How far `point` is from the wall a wave sweeping (dirX, dirY) starts at. */
export function alongWave(point: Vec2, dirX: number, dirY: number, size: number): number {
  if (dirX > 0) return point.x;
  if (dirX < 0) return size - point.x;
  if (dirY > 0) return point.y;
  return size - point.y;
}

/** How far a wave that began on `waveAt` has come from its starting wall on `tick`. */
export function waveFront(waveAt: number, tick: number, size: number): number {
  return ((tick - waveAt + 1) * size) / WAVE_TICKS;
}

/** The way a wave sweeps: along the main axis from Poseidon toward its nearest enemy. */
export function waveDirection(self: BallState, enemies: readonly BallState[]): Vec2 {
  let best: BallState | undefined;
  let bestDistance = Infinity;
  for (const ball of enemies) {
    const dx = ball.position.x - self.position.x;
    const dy = ball.position.y - self.position.y;
    if (dx * dx + dy * dy < bestDistance) {
      bestDistance = dx * dx + dy * dy;
      best = ball;
    }
  }
  const dx = best === undefined ? 1 : best.position.x - self.position.x;
  const dy = best === undefined ? 0 : best.position.y - self.position.y;
  if (Math.abs(dx) >= Math.abs(dy)) return { x: dx < 0 ? -1 : 1, y: 0 };
  return { x: 0, y: dy < 0 ? -1 : 1 };
}

/**
 * Poseidon (ADR 0095): from FIRST_WAVE_TICK, then every WAVE_EVERY_TICKS, a wave sweeps the whole
 * court in WAVE_TICKS, from the wall behind it toward its nearest enemy. An enemy inside the wave
 * (WAVE_DEPTH deep) is turned toward the far wall every tick (a `steer` of WAVE_PUSH, a heavier
 * ball less: lightnessOf), and one that hits that wall within CRASH_BY_TICKS crashes for
 * CRASH_DAMAGE. A phased ball is not carried. Its own bump is light.
 */
export const poseidon = defineBall<PoseidonState>({
  id: 'poseidon',
  name: 'Poseidon',
  description: 'Its waves sweep the court and dash its enemies against the wall.',
  color: '#3b6fd8',
  ability: { name: 'Wave', shownBy: { kind: 'hookDamage', hook: 'onTick' }, tipOn: 'struck' },
  howItWorks: [
    `Every ${secondsOf(WAVE_EVERY_TICKS)} s a wave sweeps the court toward its nearest enemy and carries it to the far wall; a heavier ball stands firmer.`,
    `A carried ball that hits that wall takes ${String(CRASH_DAMAGE)}.`,
  ],
  radius: STANDARD_BALL_RADIUS,
  speed: 760,
  maxHealth: 61,
  contactDamage: 7,
  initialAbilityState: {
    nextWave: FIRST_WAVE_TICK,
    waveAt: -WAVE_EVERY_TICKS,
    dirX: 1,
    dirY: 0,
    swept: [],
    crashed: [],
    splashAt: -1,
    splashX: 0,
    splashY: 0,
  },
  hooks: {
    onTick: ({ world, self, isPhased }) => {
      const size = world.arena.size;
      const enemies = world.balls.filter(
        (ball) => sideOf(ball) !== sideOf(self) && ball.health > 0,
      );
      let state = self.abilityState;
      let changed = false;
      if (world.tick >= state.nextWave) {
        const dir = waveDirection(self, enemies);
        state = {
          ...state,
          nextWave: world.tick + WAVE_EVERY_TICKS,
          waveAt: world.tick,
          dirX: dir.x,
          dirY: dir.y,
          swept: [],
          crashed: [],
        };
        changed = true;
      }
      const { waveAt, dirX, dirY } = state;
      const since = world.tick - waveAt;
      if (since >= CRASH_BY_TICKS) return changed ? [{ kind: 'setAbilityState', state }] : [];
      const actions: AbilityAction<PoseidonState>[] = [];
      const front = waveFront(waveAt, world.tick, size);
      const swept = [...state.swept];
      const crashed = [...state.crashed];
      let splash = { splashAt: state.splashAt, splashX: state.splashX, splashY: state.splashY };
      for (const ball of enemies) {
        const along = alongWave(ball.position, dirX, dirY, size);
        if (since < WAVE_TICKS && along <= front && along > front - WAVE_DEPTH) {
          if (isPhased(ball)) continue;
          if (!swept.includes(ball.id)) swept.push(ball.id);
          actions.push({
            kind: 'steer',
            targetId: ball.id,
            toward: {
              x: dirX === 0 ? ball.position.x : dirX > 0 ? size : 0,
              y: dirY === 0 ? ball.position.y : dirY > 0 ? size : 0,
            },
            share: WAVE_PUSH * lightnessOf(ball.radius),
          });
          continue;
        }
        if (!swept.includes(ball.id) || crashed.includes(ball.id)) continue;
        const atFarWall = size - along - ball.radius <= WALL_GAP;
        const awayFromIt = ball.velocity.x * dirX + ball.velocity.y * dirY < 0;
        if (!atFarWall || !awayFromIt) continue;
        crashed.push(ball.id);
        splash = {
          splashAt: world.tick,
          splashX: dirX === 0 ? ball.position.x : dirX > 0 ? size : 0,
          splashY: dirY === 0 ? ball.position.y : dirY > 0 ? size : 0,
        };
        actions.push({ kind: 'damage', targetId: ball.id, amount: CRASH_DAMAGE });
      }
      const news = swept.length !== state.swept.length || crashed.length !== state.crashed.length;
      if (!changed && !news) return actions;
      return [
        { kind: 'setAbilityState', state: { ...state, swept, crashed, ...splash } },
        ...actions,
      ];
    },
  },
});
