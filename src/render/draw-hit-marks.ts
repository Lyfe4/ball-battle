// Draws the marks tracked in hit-marks.ts (ADR 0100), over the balls. Each holds its shape and
// fades (the Sniper's trace under the balls, the rest over them); without reduced motion a burst's rays and ring grow outwards, a puff swells and its chips
// fly, and "Direct!" pops up and rises. With reduced motion nothing grows, flies or rises: each is
// drawn still where it starts and fades (ADR 0007 §4).
import type { DefinitionLookup, Vec2, WorldState } from '../sim/types.ts';
import { ownerColor } from './ball-colors.ts';
import type { BurstMark, DirectMark, HitMarkFrame, PuffMark, TraceMark } from './hit-marks.ts';
import { theme } from './theme.ts';

/** Eases out: fast at first, settling at the end. */
const easeOut = (t: number): number => 1 - (1 - t) * (1 - t);

/** The arena's one family (ADR 0032), for "Direct!". */
const FONT_FAMILY = "'Bricolage Grotesque Variable', system-ui, sans-serif";

/** Rays fanned along the contact plane, both sides: `each` a side, `spread` radians apart. */
function rays(
  ctx: CanvasRenderingContext2D,
  { point, into }: BurstMark,
  each: number,
  inner: number,
  length: number,
  lean: number,
): void {
  const plane = Math.atan2(into.y, into.x) + Math.PI / 2;
  ctx.beginPath();
  for (const side of [0, Math.PI]) {
    for (let index = 0; index < each; index++) {
      // Leaning into the ball that was hit, so a glance's scuffs trail off along its surface.
      const tilt = (side === 0 ? 1 : -1) * lean;
      const angle = plane + side + (index - (each - 1) / 2) * theme.burstSpread + tilt;
      const ux = Math.cos(angle);
      const uy = Math.sin(angle);
      ctx.moveTo(point.x + ux * inner, point.y + uy * inner);
      ctx.lineTo(point.x + ux * (inner + length), point.y + uy * (inner + length));
    }
  }
  ctx.stroke();
}

function drawBurst(ctx: CanvasRenderingContext2D, burst: BurstMark, still: boolean): void {
  const t = burst.progress;
  const grow = still ? 0 : theme.burstGrow * easeOut(t);
  ctx.globalAlpha = 1 - t * t;
  ctx.strokeStyle = theme.burstColor;
  ctx.lineCap = 'round';
  if (burst.kind === 'glance') {
    ctx.lineWidth = theme.burstGlanceWidth;
    rays(ctx, burst, 1, theme.burstInner + grow, theme.burstGlanceLength, 0.35);
    return;
  }
  if (burst.kind === 'angled') {
    ctx.lineWidth = theme.burstAngledWidth;
    rays(ctx, burst, 2, theme.burstInner + grow, theme.burstAngledLength, 0);
    return;
  }
  ctx.lineWidth = theme.burstHeadOnWidth;
  rays(ctx, burst, 3, theme.burstInner + grow, theme.burstHeadOnLength, 0);
  ctx.globalAlpha = (1 - t) * theme.burstRingAlpha;
  ctx.lineWidth = theme.burstRingWidth;
  ctx.beginPath();
  ctx.arc(burst.point.x, burst.point.y, theme.burstRing + grow * 1.5, 0, Math.PI * 2);
  ctx.stroke();
}

function drawDirect(
  ctx: CanvasRenderingContext2D,
  { point, progress }: DirectMark,
  courtSize: number,
  still: boolean,
): void {
  const pop = still ? 1 : 1 + 0.3 * Math.max(0, 1 - progress / 0.2);
  const rise = still ? 0 : theme.directRise * easeOut(progress);
  const size = theme.directSize * pop;
  const appear = still ? Math.min(1, progress / 0.15) : 1;
  ctx.globalAlpha = Math.min(appear, progress < 0.65 ? 1 : (1 - progress) / 0.35);
  ctx.font = `800 ${String(Math.round(size))}px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.22;
  ctx.strokeStyle = theme.directEdge;
  ctx.fillStyle = theme.directFill;
  // Kept on the court: never cut off by a wall it was bumped against.
  const half = ctx.measureText(theme.directText).width / 2 + ctx.lineWidth;
  const x = Math.min(courtSize - half, Math.max(half, point.x));
  const y = Math.max(size / 2, point.y - theme.directLift - rise);
  ctx.strokeText(theme.directText, x, y);
  ctx.fillText(theme.directText, x, y);
}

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
    ctx.arc(centre.x, centre.y, radius * swell, 0, Math.PI * 2);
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

/** Every hit mark over the balls: puffs first, then bursts, then "Direct!" on top. */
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
  if (marks.bursts.length === 0 && marks.puffs.length === 0 && marks.directs.length === 0) return;
  ctx.save();
  for (const puff of marks.puffs)
    drawPuff(ctx, puff, ownerColor(world.balls, definitions, puff.ownerId), reducedMotion);
  for (const burst of marks.bursts) drawBurst(ctx, burst, reducedMotion);
  for (const direct of marks.directs) drawDirect(ctx, direct, world.arena.size, reducedMotion);
  ctx.restore();
}
