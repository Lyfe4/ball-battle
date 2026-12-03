// Draws a hit's sparks, its ring and where a two-way head-on bump met (hits.ts, ADR 0100 addendum
// on hit effects v3), over the balls. Sparks are short strokes in the hitter's colour on a dark
// edge, so they read on the floor and on any ball. With reduced motion nothing flies or grows:
// sparks sit a little out from where they start and fade, the ring holds its size and fades, and
// the meeting flash fades where it is (ADR 0007 §4).
import type { DefinitionLookup, Vec2, WorldState } from '../sim/types.ts';
import { ownerColor } from './ball-colors.ts';
import { sparkSegments, type HitFrame } from './hits.ts';
import { theme } from './theme.ts';

function strokeAll(ctx: CanvasRenderingContext2D, segments: readonly [Vec2, Vec2][]): void {
  ctx.beginPath();
  for (const [from, to] of segments) {
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
  }
  ctx.stroke();
}

/** Every hit's sparks, rings and meeting flashes, over the balls. */
export function drawHits(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  definitions: DefinitionLookup,
  hits: HitFrame | undefined,
  still: boolean,
): void {
  if (hits === undefined) return;
  if (hits.sparks.length === 0 && hits.rings.length === 0 && hits.meets.length === 0) return;
  ctx.save();
  // Square ends: round ones cost half as much again to draw, and at a spark's size don't show.
  ctx.lineCap = 'butt';
  for (const frame of hits.sparks) {
    const p = frame.progress;
    const segments = sparkSegments(frame, still);
    const light = frame.tier === 'light';
    ctx.globalAlpha = 1 - p * p;
    // One path for the dark edge, one for the colour: two strokes a hit however many sparks.
    ctx.strokeStyle = theme.hitSparkEdge;
    ctx.lineWidth = light ? 11 : 13;
    strokeAll(ctx, segments);
    ctx.strokeStyle = ownerColor(world.balls, definitions, frame.sourceId);
    ctx.lineWidth = light ? 6 : 8;
    strokeAll(ctx, segments);
  }
  ctx.strokeStyle = theme.hitRing;
  ctx.lineWidth = 6;
  for (const { targetId, progress: p } of hits.rings) {
    const ball = world.balls.find((one) => one.id === targetId);
    if (ball === undefined || ball.health <= 0) continue;
    const grow = still ? 1.3 : 1.05 + 0.75 * (2 * p - p * p);
    ctx.globalAlpha = 0.55 * (1 - p);
    ctx.beginPath();
    ctx.arc(ball.position.x, ball.position.y, ball.radius * grow, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = theme.hitRing;
  for (const { point, progress: p } of hits.meets) {
    ctx.globalAlpha = 0.9 * (1 - p) * (1 - p);
    ctx.beginPath();
    ctx.arc(point.x, point.y, still ? 26 : 20 + 18 * p, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
