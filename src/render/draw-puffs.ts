// Draws the court puffs tracked in puffs.ts (ADR 0105), over the balls. With reduced motion nothing
// drifts or flies: each puff appears where it starts and fades.
import { fillCircle, strokeCircle, TAU } from './circle.ts';
import { easeOut } from './curves.ts';
import type { CannonPuff, EarthPuff, PuffFrame, SwapPuff } from './puffs.ts';
import { theme } from './theme.ts';

/** 0 to 1, the same for the same index: where each clod or wisp goes. */
const scatter = (i: number): number => {
  const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * A broadside's smoke: a short orange flash at the muzzle, then a cluster of grey puffs swelling
 * and drifting on after the cannonball, fading.
 */
function drawCannon(ctx: CanvasRenderingContext2D, puff: CannonPuff, still: boolean): void {
  const t = puff.progress;
  const { point, way } = puff;
  const side = { x: -way.y, y: way.x };
  const drift = still ? 0 : easeOut(t) * theme.cannonSmokeDrift;
  ctx.save();
  if (t < 0.18 && !still) {
    ctx.globalAlpha = 1 - t / 0.18;
    ctx.fillStyle = theme.cannonFlash;
    fillCircle(ctx, point.x + way.x * 6, point.y + way.y * 6, theme.cannonSmokeSize * 0.7);
  }
  ctx.globalAlpha = 0.85 * (1 - t);
  for (let i = 0; i < 5; i += 1) {
    const along = drift * (0.35 + 0.65 * scatter(i)) + i * 6;
    const across = (scatter(i + 7) - 0.5) * theme.cannonSmokeSize * (still ? 0.6 : 1 + t);
    const size = theme.cannonSmokeSize * (0.45 + 0.35 * scatter(i + 3)) * (still ? 1 : 0.7 + t);
    const x = point.x + way.x * along + side.x * across;
    const y = point.y + way.y * along + side.y * across;
    ctx.fillStyle = theme.cannonSmokeShade;
    fillCircle(ctx, x + 3, y + 3, size);
    ctx.fillStyle = theme.cannonSmoke;
    fillCircle(ctx, x, y, size * 0.92);
  }
  ctx.restore();
}

/** A puff of lavender smoke at a point: a ring of soft discs swelling out, fading. */
function smokeAt(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, still: boolean) {
  const spread = still ? 0.5 : easeOut(t);
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * TAU + 0.4;
    const d = 18 + 28 * spread * (0.7 + 0.3 * scatter(i));
    const size = 18 * (1 - 0.35 * spread) + 6 * scatter(i + 2);
    ctx.fillStyle = theme.swapSmokeShade;
    fillCircle(ctx, x + Math.cos(a) * d + 2, y + Math.sin(a) * d + 2, size);
    ctx.fillStyle = theme.swapSmoke;
    fillCircle(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, size * 0.92);
  }
}

/**
 * A swap: a gold arc from where the Trickster stood to where it went, drawn quickly and fading,
 * with a puff of smoke at each end.
 */
function drawSwap(ctx: CanvasRenderingContext2D, puff: SwapPuff, still: boolean): void {
  const t = puff.progress;
  const { from, to } = puff;
  const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  // The arc bows out to one side by a fifth of its length.
  const bow = { x: mid.x - dy * 0.2, y: mid.y + dx * 0.2 };
  ctx.save();
  ctx.globalAlpha = 1 - t;
  ctx.strokeStyle = theme.swapArc;
  ctx.lineCap = 'round';
  ctx.lineWidth = 7 * (1 - t) + 2;
  ctx.setLineDash([18, 14]);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(bow.x, bow.y, to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 0.9 * (1 - t) * (1 - t);
  smokeAt(ctx, from.x, from.y, t, still);
  smokeAt(ctx, to.x, to.y, t, still);
  ctx.restore();
}

/** Earth thrown up where a Mole burst out: clods flying out and falling, and a ring of dust. */
function drawEarth(ctx: CanvasRenderingContext2D, puff: EarthPuff, still: boolean): void {
  const t = puff.progress;
  const { point } = puff;
  const fly = still ? 0.25 : easeOut(t);
  ctx.save();
  ctx.globalAlpha = 0.55 * (1 - t);
  ctx.strokeStyle = theme.earthDust;
  ctx.lineWidth = 10 * (1 - t) + 2;
  strokeCircle(ctx, point.x, point.y, 40 + theme.earthReach * 0.6 * fly);
  ctx.globalAlpha = 1 - t * t;
  for (let i = 0; i < theme.earthClods; i += 1) {
    const a = (i / theme.earthClods) * TAU + scatter(i) * 0.6;
    const reach = theme.earthReach * (0.55 + 0.45 * scatter(i + 5)) * fly;
    // They fall a little as they fly: down the court, as the shadows do.
    const fall = still ? 0 : 36 * t * t;
    const size = 9 * (1 - 0.5 * t) + 4 * scatter(i + 9);
    ctx.fillStyle = i % 3 === 0 ? theme.earthClodLit : theme.earthClod;
    fillCircle(
      ctx,
      point.x + Math.cos(a) * (36 + reach),
      point.y + Math.sin(a) * (36 + reach) + fall,
      size,
    );
  }
  ctx.restore();
}

/** Every puff showing this frame. */
export function drawPuffs(ctx: CanvasRenderingContext2D, puffs: PuffFrame, still: boolean): void {
  for (const puff of puffs.earth) drawEarth(ctx, puff, still);
  for (const puff of puffs.cannons) drawCannon(ctx, puff, still);
  for (const puff of puffs.swaps) drawSwap(ctx, puff, still);
}
