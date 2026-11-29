// Poseidon's wave (ADR 0096) on the court. Wind-up: a swell rises along the wall
// it will come from over the last half second (and the sea in Poseidon is at its brim). Impact: a
// curling crest with white foam caps rolls across, a translucent body of water behind it with a
// moving texture and spray ahead; each enemy it carries rides in foam; at the far wall a splash.
// Recovery: the water drains and the foam fades. Read from sim state only (ADR 0007). Reduced
// motion: the same wave without texture, spray or churning foam (the wave's speed is the sim's).
import {
  CRASH_BY_TICKS,
  WAVE_DEPTH,
  WAVE_TICKS,
  waveDirection,
  waveFront,
} from '../sim/balls/poseidon.ts';
import { sideOf } from '../sim/side.ts';
import type { BallState, WorldState } from '../sim/types.ts';
import { theme } from './theme.ts';

const TAU = Math.PI * 2;
const scatter = (i: number): number => {
  const x = Math.sin(i * 78.233 + 1.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Turns the canvas so a wave sweeping (dirX, dirY) runs along +x from x = 0, its crest across y,
 * on a court of `size`.
 */
function alongFrame(ctx: CanvasRenderingContext2D, dirX: number, dirY: number, size: number): void {
  if (dirX > 0) return;
  if (dirX < 0) ctx.transform(-1, 0, 0, 1, size, 0);
  else if (dirY > 0) ctx.transform(0, 1, 1, 0, 0, 0);
  else ctx.transform(0, -1, 1, 0, 0, size);
}

/** The crest line at `front`: where along the court it reaches at each point across it. */
const crestAt = (front: number, across: number, tick: number, still: boolean): number =>
  front + 14 * Math.sin(across / 70 + (still ? 0 : tick * 0.35));

/** The swell before a wave: a rising line of water along the wall it will come from. */
function drawSwell(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  ball: BallState,
  still: boolean,
): void {
  const next = ball.abilityState['nextWave'];
  if (typeof next !== 'number') return;
  const left = next - world.tick;
  if (left <= 0 || left > theme.swellTicks) return;
  const rise = 1 - left / theme.swellTicks;
  const enemies = world.balls.filter((b) => sideOf(b) !== sideOf(ball) && b.health > 0);
  const dir = waveDirection(ball, enemies);
  const size = world.arena.size;
  ctx.save();
  alongFrame(ctx, dir.x, dir.y, size);
  const deep = 10 + 50 * rise;
  const water = ctx.createLinearGradient(0, 0, deep, 0);
  water.addColorStop(0, theme.waveDeep);
  water.addColorStop(1, 'rgba(90, 169, 255, 0)');
  ctx.globalAlpha = 0.7 * rise;
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, deep, size);
  ctx.strokeStyle = theme.waveFoam;
  ctx.lineWidth = 4 + 4 * rise;
  ctx.beginPath();
  for (let y = 0; y <= size; y += 20) {
    const x = deep * 0.8 + 6 * Math.sin(y / 45 + (still ? 0 : world.tick * 0.3));
    if (y === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** The wave rolling across: water body, texture, curling crest, foam caps, spray. */
function drawRoller(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  ball: BallState,
  still: boolean,
): void {
  const { waveAt, dirX, dirY } = ball.abilityState;
  if (typeof waveAt !== 'number' || typeof dirX !== 'number' || typeof dirY !== 'number') return;
  const since = world.tick - waveAt;
  // The water drains for a moment after the crest reaches the far wall.
  if (since < 0 || since >= WAVE_TICKS + theme.waveDrainTicks) return;
  const size = world.arena.size;
  const rolling = since < WAVE_TICKS;
  const drain = rolling ? 1 : 1 - (since - WAVE_TICKS) / theme.waveDrainTicks;
  const front = Math.min(size, waveFront(waveAt, world.tick, size));
  const back = Math.max(0, front - WAVE_DEPTH * 1.6);
  const t = world.tick;
  ctx.save();
  alongFrame(ctx, dirX, dirY, size);
  // The body: deep and clear behind, brighter toward the crest.
  const body = ctx.createLinearGradient(back, 0, front, 0);
  body.addColorStop(0, 'rgba(40, 110, 220, 0)');
  body.addColorStop(0.6, theme.waveDeep);
  body.addColorStop(1, theme.waveLight);
  ctx.globalAlpha = theme.waveAlpha * drain;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(back, 0);
  for (let y = 0; y <= size; y += 20) ctx.lineTo(crestAt(front, y, t, still), y);
  ctx.lineTo(back, size);
  ctx.closePath();
  ctx.fill();
  if (!still) {
    // A moving texture: light streaks drifting through the water.
    ctx.globalAlpha = 0.35 * drain;
    ctx.strokeStyle = theme.waveLight;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let k = 0; k < 14; k += 1) {
      const y = ((k * 83 + t * 6) % (size + 80)) - 40;
      const x = back + (front - back) * (0.25 + 0.6 * scatter(k));
      ctx.moveTo(x - 30, y);
      ctx.quadraticCurveTo(x, y - 10, x + 30, y);
    }
    ctx.stroke();
  }
  if (rolling) {
    // The crest: a curling lip of water, its underside in shadow, foam caps riding on it.
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = theme.waveCrest;
    ctx.lineWidth = 12;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let y = 0; y <= size; y += 20) {
      const x = crestAt(front, y, t, still);
      if (y === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = theme.waveShadow;
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let y = 0; y <= size; y += 20) {
      const x = crestAt(front, y, t, still) - 14;
      if (y === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = theme.waveFoam;
    ctx.globalAlpha = 0.95;
    for (let k = 0; k < 26; k += 1) {
      const y = (k + 0.5) * (size / 26);
      const x = crestAt(front, y, t, still);
      const bob = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 0.5 + k * 1.3);
      ctx.beginPath();
      ctx.arc(x + 4, y, 9 + 7 * bob, 0, TAU);
      ctx.fill();
    }
    if (!still) {
      // Spray thrown ahead of the crest.
      for (let k = 0; k < 30; k += 1) {
        const y = scatter(k + t) * size;
        const x = crestAt(front, y, t, still) + 18 + 50 * scatter(k * 3 + t);
        ctx.globalAlpha = 0.7 * scatter(k + 5);
        ctx.beginPath();
        ctx.arc(x, y, 3 + 3 * scatter(k + 9), 0, TAU);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

/** Foam churning round each enemy the wave is carrying, until it crashes or the wave is spent. */
function drawCarried(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  ball: BallState,
  still: boolean,
): void {
  const { waveAt, swept, crashed } = ball.abilityState;
  if (typeof waveAt !== 'number' || !Array.isArray(swept) || !Array.isArray(crashed)) return;
  const since = world.tick - waveAt;
  if (since < 0 || since >= CRASH_BY_TICKS) return;
  ctx.save();
  ctx.fillStyle = theme.waveFoam;
  for (const target of world.balls) {
    if (!swept.includes(target.id) || crashed.includes(target.id) || target.health <= 0) continue;
    const fade = Math.min(1, (CRASH_BY_TICKS - since) / 30);
    for (let k = 0; k < 10; k += 1) {
      const a = (k / 10) * TAU + (still ? 0 : world.tick * 0.12);
      const out = target.radius + 4 + (still ? 0 : 4 * Math.sin(world.tick * 0.4 + k));
      ctx.globalAlpha = 0.85 * fade;
      ctx.beginPath();
      ctx.arc(
        target.position.x + Math.cos(a) * out,
        target.position.y + Math.sin(a) * out,
        7 + 3 * scatter(k),
        0,
        TAU,
      );
      ctx.fill();
    }
  }
  ctx.restore();
}

/** A crash: water bursting off the wall where the carried ball hit it, a ring of foam spreading. */
function drawSplash(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  ball: BallState,
  still: boolean,
): void {
  const { splashAt, splashX, splashY, dirX, dirY } = ball.abilityState;
  if (typeof splashAt !== 'number' || splashAt < 0) return;
  if (typeof splashX !== 'number' || typeof splashY !== 'number') return;
  if (typeof dirX !== 'number' || typeof dirY !== 'number') return;
  const since = world.tick - splashAt;
  if (since < 0 || since >= theme.splashTicks) return;
  const t = (since + 1) / theme.splashTicks;
  const fade = 1 - t;
  // Away from the wall it hit.
  const ax = -dirX;
  const ay = -dirY;
  ctx.save();
  ctx.globalAlpha = 0.8 * fade;
  ctx.strokeStyle = theme.waveFoam;
  ctx.lineWidth = 8 * fade + 2;
  ctx.beginPath();
  const base = Math.atan2(ay, ax);
  ctx.arc(splashX, splashY, 30 + (still ? 60 : 120 * t), base - Math.PI / 2, base + Math.PI / 2);
  ctx.stroke();
  ctx.fillStyle = theme.waveFoam;
  for (let k = 0; k < (still ? 0 : 18); k += 1) {
    const a = base + (scatter(k) - 0.5) * Math.PI * 0.95;
    const speed = 120 + 160 * scatter(k + 7);
    const x = splashX + Math.cos(a) * speed * t;
    const y = splashY + Math.sin(a) * speed * t + 90 * t * t;
    ctx.globalAlpha = fade;
    ctx.beginPath();
    ctx.arc(x, y, 5 + 6 * scatter(k + 2) * fade, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 0.6 * fade;
  ctx.beginPath();
  ctx.arc(splashX + ax * 20, splashY + ay * 20, 26 * (still ? 1 : 0.6 + 0.8 * t), 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Every Poseidon's sea. The swell and the water go under the balls, the foam and splash over. */
export function drawSeaUnder(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  still: boolean,
): void {
  for (const ball of world.balls) {
    if (typeof ball.abilityState['waveAt'] !== 'number' || ball.health <= 0) continue;
    drawSwell(ctx, world, ball, still);
    drawRoller(ctx, world, ball, still);
  }
}
export function drawSeaOver(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  still: boolean,
): void {
  for (const ball of world.balls) {
    if (typeof ball.abilityState['waveAt'] !== 'number') continue;
    drawCarried(ctx, world, ball, still);
    drawSplash(ctx, world, ball, still);
  }
}
