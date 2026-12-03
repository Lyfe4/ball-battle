// The Inferno's burning patches on the court (ADR 0034; their look, ADR 0100 addendum "the
// Inferno, layered"): a ring of fire. While it catches, an ember grows at its centre; once it
// burns, a scorched blot fills exactly the zone's circle (its ragged edge never leaves it) over a
// bed of coals, glowing brighter just after each burn, with a ring of layered flames (ember red,
// orange, amber) standing just inside its edge, shrinking and fading as it burns out. Everything is
// read from the zone and the tick (burnLook), seeded by the zone's id, so a replay draws the same
// fire. Reduced motion: the flames never flicker, only burn lower and fade.
import type { WorldState } from '../sim/types.ts';
import type { Painter } from './ball-designs/types.ts';
import { flame } from './fire-shapes.ts';
import { tonguesOf } from './fire-tongues.ts';
import { burnLook, idNumber } from './zone-geometry.ts';
import { theme } from './theme.ts';

type Zone = WorldState['zones'][number];

/** The blot's outline: this many bumps round its edge, dipping in by up to fireScorchDip of r. */
const BUMPS = 11;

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

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/** The layers of a flame on the court, outside in, each this share of the flame's size. */
const LAYERS = [
  ['fireEmber', 1],
  ['fireOrange', 0.72],
  ['fireAmber', 0.45],
] as const;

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
  ctx.save();
  if (caught < 1) {
    // Catching: an ember at the centre, growing.
    ctx.globalAlpha = 0.8 * caught;
    ctx.fillStyle = theme.fireOrange;
    disc(ctx, x, y, r * 0.3 * caught);
    ctx.restore();
    return;
  }
  const fade = 0.45 + 0.55 * life;
  ctx.globalAlpha = 0.85 * fade;
  ctx.fillStyle = theme.fireScorch;
  blot(ctx, zone, idNumber(zone.id));
  // The bed of coals, brighter just after a burn: an orange glow round a hot heart.
  ctx.globalAlpha = (0.35 + 0.35 * glow) * fade;
  ctx.fillStyle = theme.fireDeep;
  disc(ctx, x, y, r * 0.62);
  ctx.globalAlpha = (0.3 + 0.4 * glow) * fade;
  ctx.fillStyle = theme.fireAmber;
  disc(ctx, x, y, r * 0.3);
  ctx.globalAlpha = fade;
  const painter: Painter = ctx;
  for (const tongue of tonguesOf(zone, tick, still)) {
    for (const [color, share] of LAYERS) {
      ctx.save();
      ctx.translate(tongue.x, tongue.y);
      ctx.fillStyle = theme[color];
      flame(painter, tongue.base * share, tongue.height * share, tongue.lean * share);
      ctx.restore();
    }
  }
  ctx.restore();
}
