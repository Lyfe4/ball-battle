// Ra's Solar Flare (ADR 0095) on the court. Wind-up: sparks drawing in during
// the last second of its charge. Impact: the flare, a white-hot ring sweeping out to its reach with
// ray spikes, heat shimmer and sparks, its enemies scorched. Recovery: smoke off the scorched, and a
// puff when a hit cuts a charge short. Read from sim state only (ADR 0007); the arena's own
// hit-pause marks the flare's hit (impact.ts: 38 is past full impact). Reduced motion: no sparks,
// shimmer or drift; the ring shows calm at its full reach and fades.
import { CHARGE_TICKS, FLARE_REACH } from '../sim/balls/ra.ts';
import type { BallState, WorldState } from '../sim/types.ts';
import { flareCharge, fizzleOf, RAYS, sinceFlare } from './ball-designs/ra.ts';
import { theme } from './theme.ts';

const TAU = Math.PI * 2;
/** A fixed scatter in [0, 1) for spark `i`: the same every replay, no randomness. */
const scatter = (i: number): number => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const easeOut = (t: number): number => 1 - (1 - t) * (1 - t) * (1 - t);

function isRa(ball: BallState): boolean {
  return typeof ball.abilityState['flaredAt'] === 'number' && ball.health > 0;
}

/** The last second of a charge: sparks drawing in to the disc from round it. */
function drawGather(ctx: CanvasRenderingContext2D, ball: BallState, tick: number): void {
  const charge = flareCharge(ball, tick);
  const left = (1 - charge) * CHARGE_TICKS;
  if (charge <= 0 || left > theme.raGatherTicks) return;
  const near = 1 - left / theme.raGatherTicks;
  ctx.save();
  ctx.strokeStyle = theme.raSpark;
  ctx.lineCap = 'round';
  ctx.lineWidth = 7;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 10; i += 1) {
    const cycle = ((tick + i * 7) % 22) / 22;
    const a = (i / 10) * TAU + scatter(i) * 0.6;
    const from = ball.radius * (2.4 - 1.2 * cycle);
    const to = from - ball.radius * 0.35;
    ctx.globalAlpha = (0.35 + 0.65 * near) * Math.sin(cycle * Math.PI);
    ctx.beginPath();
    ctx.moveTo(ball.position.x + Math.cos(a) * from, ball.position.y + Math.sin(a) * from);
    ctx.lineTo(ball.position.x + Math.cos(a) * to, ball.position.y + Math.sin(a) * to);
    ctx.stroke();
  }
  ctx.restore();
}

/** A charge cut short: small puffs of grey smoke off the rays that were lit. */
function drawFizzle(
  ctx: CanvasRenderingContext2D,
  ball: BallState,
  tick: number,
  still: boolean,
): void {
  const fizzle = fizzleOf(ball, tick);
  if (!fizzle) return;
  const t = 1 - fizzle.left;
  ctx.save();
  ctx.fillStyle = theme.raSmoke;
  for (let i = 0; i < fizzle.lit; i += 1) {
    const a = (i * TAU) / RAYS - Math.PI / 2;
    const out = ball.radius * (1.02 + (still ? 0 : 0.5 * t));
    ctx.globalAlpha = 0.55 * (1 - t);
    ctx.beginPath();
    ctx.arc(
      ball.position.x + Math.cos(a) * out,
      ball.position.y + Math.sin(a) * out - (still ? 0 : 18 * t),
      7 + 9 * t,
      0,
      TAU,
    );
    ctx.fill();
  }
  ctx.restore();
}

/** The flare: a white-hot ring out to its reach, ray spikes on it, shimmer and sparks. */
function drawBurst(
  ctx: CanvasRenderingContext2D,
  ball: BallState,
  tick: number,
  still: boolean,
): void {
  const since = sinceFlare(ball, tick, theme.raFlareTicks);
  if (since === undefined) return;
  const t = (since + 1) / theme.raFlareTicks;
  const { x, y } = ball.position;
  const reach = ball.radius + FLARE_REACH * (still ? 1 : easeOut(t));
  const fade = 1 - t;
  ctx.save();
  if (!still) ctx.globalCompositeOperation = 'lighter';
  // The light filling the ring, strongest at once.
  const light = ctx.createRadialGradient(x, y, ball.radius, x, y, reach);
  light.addColorStop(0, theme.raFlareInner);
  light.addColorStop(1, 'rgba(255, 241, 184, 0)');
  ctx.globalAlpha = (still ? 0.2 : 0.55) * fade * fade;
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(x, y, reach, 0, TAU);
  ctx.fill();
  if (!still) {
    // Heat shimmer: faint wavering rings inside the light.
    ctx.globalAlpha = 0.22 * fade;
    ctx.strokeStyle = theme.raFlareRing;
    ctx.lineWidth = 3;
    for (const share of [0.45, 0.68, 0.88]) {
      ctx.beginPath();
      for (let k = 0; k <= 48; k += 1) {
        const a = (k / 48) * TAU;
        const rr = reach * share + 7 * Math.sin(a * 9 + tick * 0.9 + share * 10);
        if (k === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.stroke();
    }
  }
  // The ring: a wide soft glow under a white-hot line, and a spike out from it along each ray.
  if (!still) {
    ctx.globalAlpha = 0.45 * fade;
    ctx.strokeStyle = theme.raSpark;
    ctx.lineWidth = 46 * fade + 10;
    ctx.beginPath();
    ctx.arc(x, y, reach, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = (still ? 0.7 : 1) * fade;
  ctx.strokeStyle = still ? theme.raFlareRing : theme.raFlareInner;
  ctx.lineWidth = theme.flareLine * (still ? 0.7 : 0.6 + fade);
  ctx.beginPath();
  ctx.arc(x, y, reach, 0, TAU);
  ctx.stroke();
  if (!still) {
    ctx.fillStyle = theme.raRayHot;
    for (let i = 0; i < RAYS; i += 1) {
      const a = (i * TAU) / RAYS - Math.PI / 2;
      const long = (i % 2 === 0 ? 120 : 70) * fade;
      const half = 0.07;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a - half) * (reach - 10), y + Math.sin(a - half) * (reach - 10));
      ctx.lineTo(x + Math.cos(a) * (reach + long), y + Math.sin(a) * (reach + long));
      ctx.lineTo(x + Math.cos(a + half) * (reach - 10), y + Math.sin(a + half) * (reach - 10));
      ctx.closePath();
      ctx.fill();
    }
    // Sparks flying out past the ring.
    ctx.strokeStyle = theme.raSpark;
    ctx.lineCap = 'round';
    ctx.lineWidth = 6;
    for (let i = 0; i < 36; i += 1) {
      const a = (i / 36) * TAU + scatter(i + 3) * 0.3;
      const go = reach * (0.75 + 0.45 * scatter(i + 11));
      ctx.globalAlpha = fade;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * go, y + Math.sin(a) * go);
      ctx.lineTo(x + Math.cos(a) * (go + 34 * fade), y + Math.sin(a) * (go + 34 * fade));
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Each ball the flare hit: scorched, an ember ring and a char that cool, smoke rising off it. */
function drawScorch(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  ra: BallState,
  still: boolean,
): void {
  const since = sinceFlare(ra, world.tick, theme.raScorchTicks);
  const struck = ra.abilityState['struck'];
  if (since === undefined || !Array.isArray(struck)) return;
  const t = since / theme.raScorchTicks;
  for (const ball of world.balls) {
    if (!struck.includes(ball.id) || ball.health <= 0) continue;
    const { x, y } = ball.position;
    ctx.save();
    ctx.globalAlpha = 0.5 * (1 - t);
    ctx.fillStyle = theme.raChar;
    ctx.beginPath();
    ctx.arc(x, y, ball.radius, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.9 * (1 - t);
    ctx.strokeStyle = theme.raEmber;
    ctx.lineWidth = 6;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(x, y, ball.radius + 4, tick0(world.tick, still), tick0(world.tick, still) + TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = theme.raSmoke;
    for (let i = 0; i < 3; i += 1) {
      const rise = still ? 0.3 : t;
      ctx.globalAlpha = 0.45 * (1 - t);
      ctx.beginPath();
      ctx.arc(x + (i - 1) * 16, y - ball.radius - 10 - 50 * rise - i * 6, 8 + 10 * rise, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}
const tick0 = (tick: number, still: boolean): number => (still ? 0 : tick * 0.08);

/** Every Ra's flare effects. The charge sparks and fizzle go under the balls, the rest over. */
export function drawRaUnder(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  still: boolean,
): void {
  for (const ball of world.balls) {
    if (!isRa(ball)) continue;
    if (!still) drawGather(ctx, ball, world.tick);
    drawFizzle(ctx, ball, world.tick, still);
  }
}
export function drawRaOver(ctx: CanvasRenderingContext2D, world: WorldState, still: boolean): void {
  for (const ball of world.balls) {
    if (typeof ball.abilityState['flaredAt'] !== 'number') continue;
    drawScorch(ctx, world, ball, still);
    drawBurst(ctx, ball, world.tick, still);
  }
}
