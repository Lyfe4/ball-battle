// The Inferno's burning patches on the court (ADR 0034; their look, ADR 0100 addendum): fire, not
// a flat disc. While it catches, an ember grows at its centre; once it burns, a scorched blot fills
// exactly the zone's circle (its edge never leaves it, and a thin warm rim marks the reach) with
// flame tongues licking up inside it, taller just after each burn, shrinking and fading as it burns
// out. Everything is read from the zone and the tick (burnLook), seeded by the zone's id, so a
// replay draws the same fire. Reduced motion: the tongues never flicker, only burn lower and fade.
import type { WorldState } from '../sim/types.ts';
import { tonguesOf } from './fire-tongues.ts';
import { burnLook, idNumber } from './zone-geometry.ts';
import { theme } from './theme.ts';

type Zone = WorldState['zones'][number];

/** The blot's outline: this many bumps round its edge, dipping in by up to fireScorchDip of r. */
const BUMPS = 9;

function blot(ctx: CanvasRenderingContext2D, zone: Zone, seed: number): void {
  const { x, y } = zone.position;
  const r = zone.radius;
  ctx.beginPath();
  for (let index = 0; index <= BUMPS * 2; index++) {
    const angle = (index / (BUMPS * 2)) * Math.PI * 2 + seed * 0.37;
    // Every other point dips in, by a seeded amount: a ragged edge that never passes the circle.
    const dip =
      index % 2 === 0 ? 0 : theme.fireScorchDip * (0.4 + 0.6 * (((seed + index * 5) % 7) / 6));
    const reach = r * (1 - dip);
    const px = x + Math.cos(angle) * reach;
    const py = y + Math.sin(angle) * reach;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/** One tongue: a flame from a round base up to a point, `height` world units tall. */
function tongue(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  base: number,
  height: number,
) {
  ctx.beginPath();
  ctx.moveTo(bx, by - height);
  ctx.quadraticCurveTo(bx + base * 1.1, by - height * 0.35, bx + base, by);
  ctx.arc(bx, by, base, 0, Math.PI);
  ctx.quadraticCurveTo(bx - base * 1.1, by - height * 0.35, bx, by - height);
  ctx.closePath();
  ctx.fill();
}

/** A burning patch, under the balls like every zone. */
export function drawFirePatch(
  ctx: CanvasRenderingContext2D,
  zone: Zone,
  tick: number,
  still: boolean,
): void {
  const { caught, life, glow } = burnLook(zone, tick, theme.burnPulseTicks);
  const { x, y } = zone.position;
  const r = zone.radius;
  const seed = idNumber(zone.id);
  ctx.save();
  if (caught < 1) {
    // Catching: an ember at the centre, growing.
    ctx.globalAlpha = theme.burnAlpha * 1.6 * caught;
    ctx.fillStyle = theme.burnFill;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.3 * caught, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  const fade = 0.45 + 0.55 * life;
  ctx.globalAlpha = fade;
  ctx.fillStyle = theme.fireScorch;
  blot(ctx, zone, seed);
  // The warm floor of the fire, brighter just after a burn.
  ctx.globalAlpha = (theme.burnAlpha + (theme.burnPulseAlpha - theme.burnAlpha) * glow) * fade;
  ctx.fillStyle = theme.burnFill;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  for (const flame of tonguesOf(zone, tick, still)) {
    ctx.globalAlpha = fade;
    ctx.fillStyle = theme.fireTongue;
    tongue(ctx, flame.x, flame.y, flame.base, flame.height);
    ctx.fillStyle = theme.infernoHeart;
    tongue(ctx, flame.x, flame.y + flame.base * 0.2, flame.base * 0.5, flame.height * 0.5);
  }
  // The rim: exactly the zone's reach.
  ctx.globalAlpha = fade * theme.fireRimAlpha;
  ctx.strokeStyle = theme.burnEdge;
  ctx.lineWidth = theme.burnEdgeWidth;
  ctx.beginPath();
  ctx.arc(x, y, r - theme.burnEdgeWidth / 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
