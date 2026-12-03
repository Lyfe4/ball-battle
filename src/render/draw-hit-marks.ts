// Draws the marks tracked in hit-marks.ts (ADR 0100). Each holds its shape and fades (the Sniper's
// trace under the balls, a puff over them); without reduced motion a puff swells and its chips fly.
// With reduced motion nothing grows or flies: each is drawn still where it starts and fades (ADR
// 0007 §4).
import type { DefinitionLookup, Vec2, WorldState } from '../sim/types.ts';
import { ownerColor } from './ball-colors.ts';
import type { HitMarkFrame, PuffMark, TraceMark } from './hit-marks.ts';
import { theme } from './theme.ts';
import { TAU } from './circle.ts';

/** Eases out: fast at first, settling at the end. */
const easeOut = (t: number): number => 1 - (1 - t) * (1 - t);

function drawPuff(
  ctx: CanvasRenderingContext2D,
  { point, normal, progress }: PuffMark,
  color: string,
  still: boolean,
): void {
  const t = progress;
  const swell = still ? 1 : 1 + theme.puffGrow * easeOut(t);
  const along = (distance: number, side: number): Vec2 => ({
    x: point.x + normal.x * distance - normal.y * side,
    y: point.y + normal.y * distance + normal.x * side,
  });
  ctx.globalAlpha = theme.puffAlpha * (1 - t);
  ctx.fillStyle = theme.puffColor;
  ctx.beginPath();
  for (const [distance, side, radius] of [
    [10, -8, 16],
    [16, 7, 12],
    [6, 13, 10],
  ] as const) {
    const centre = along(distance * swell, side * swell);
    ctx.moveTo(centre.x + radius * swell, centre.y);
    ctx.arc(centre.x, centre.y, radius * swell, 0, TAU);
  }
  ctx.fill();
  // Two chips thrown off the wall, either side of square.
  const fly = still ? 0 : theme.puffChipTravel * easeOut(t);
  ctx.globalAlpha = 1 - t * t;
  ctx.strokeStyle = color;
  ctx.lineWidth = theme.puffChipWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const base = Math.atan2(normal.y, normal.x);
  for (const turn of [-0.7, 0.75]) {
    const ux = Math.cos(base + turn);
    const uy = Math.sin(base + turn);
    const from = theme.puffChipFrom + fly;
    ctx.moveTo(point.x + ux * from, point.y + uy * from);
    ctx.lineTo(
      point.x + ux * (from + theme.puffChipLength),
      point.y + uy * (from + theme.puffChipLength),
    );
  }
  ctx.stroke();
}

export { NO_HIT_MARKS, type HitMarkFrame } from './hit-marks.ts';

/** The Sniper's laser after its shot, fading (drawn with the laser, under the balls). */
export function drawTrace(ctx: CanvasRenderingContext2D, { from, to, progress }: TraceMark): void {
  ctx.globalAlpha = theme.laserTraceAlpha * (1 - progress);
  ctx.strokeStyle = theme.sniperLaser;
  ctx.lineWidth = theme.laserTraceWidth * (1 - 0.5 * progress);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
}

/** Every shot's puff on the wall, over the balls. */
export function drawHitMarks(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  definitions: DefinitionLookup,
  {
    hitMarks: marks,
    reducedMotion,
  }: { readonly hitMarks?: HitMarkFrame | undefined; readonly reducedMotion: boolean },
): void {
  if (marks === undefined) return;
  if (marks.puffs.length === 0) return;
  ctx.save();
  for (const puff of marks.puffs)
    drawPuff(ctx, puff, ownerColor(world.balls, definitions, puff.ownerId), reducedMotion);
  ctx.restore();
}
