import { isPulling } from '../sim/balls/magnet.ts';
import { nearestEnemy } from '../sim/balls/targeting.ts';
import type { DefinitionLookup, WorldState } from '../sim/types.ts';
import { aimLineOf, laserAlpha } from './aim-line.ts';
import { ownerColor } from './ball-colors.ts';
import type { Spark } from './effects.ts';
import { drawBoomerang } from './ball-designs/boomerang.ts';
import type { Painter } from './ball-designs/types.ts';
import { drawTrace } from './draw-hit-marks.ts';
import type { TraceMark } from './hit-marks.ts';
import { BALL_DESIGNS } from './ball-designs/index.ts';
import { theme } from './theme.ts';
import { TAU } from './circle.ts';

/**
 * Arrows and other projectiles: a short streak behind a round head, in the owner's colour. Once
 * the match is over nothing flies: the last world still holds whatever was in the air at the
 * knockout, which hung frozen over the dimmed round between rounds (a loser's boomerang, 2026-11-23
 * walk), so a finished match draws none.
 */
export function drawProjectiles(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  definitions: DefinitionLookup,
  still = false,
): void {
  if (world.match.status === 'finished') return;
  for (const projectile of world.projectiles) {
    const color = ownerColor(world.balls, definitions, projectile.ownerId);
    if (projectile.returning !== undefined) {
      drawFlyingBoomerang(ctx, projectile.position, projectile.radius, world.tick, still);
      continue;
    }

    const { x, y } = projectile.position;
    const speed = Math.hypot(projectile.velocity.x, projectile.velocity.y);
    const owner = world.balls.find((ball) => ball.id === projectile.ownerId);
    const shot = owner === undefined ? undefined : BALL_DESIGNS.get(owner.definitionId)?.shot;
    if (shot === 'spear' && speed > 0) {
      drawSpear(ctx, projectile.position, projectile.velocity, projectile.radius);
      continue;
    }
    if (shot === 'cannonball') {
      drawCannonball(ctx, projectile.position, projectile.velocity, projectile.radius);
      continue;
    }
    if (speed > 0) {
      const back = theme.projectileTrail / speed;
      ctx.beginPath();
      ctx.moveTo(x - projectile.velocity.x * back, y - projectile.velocity.y * back);
      ctx.lineTo(x, y);
      ctx.strokeStyle = color;
      ctx.lineWidth = theme.projectileTrailWidth;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x, y, projectile.radius, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

/**
 * A spear in flight (the Spartan): its main attack, so the boldest thing it draws. A long thick
 * bronze shaft behind a broad bronze head, both outlined so it reads on the floor and on a ball at
 * phone size.
 */
function drawSpear(
  ctx: CanvasRenderingContext2D,
  { x, y }: { readonly x: number; readonly y: number },
  velocity: { readonly x: number; readonly y: number },
  radius: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(velocity.y, velocity.x));
  const head = radius * theme.spearHeadLength;
  const half = radius * theme.spearHeadWidth;
  const base = -head * 0.25;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [stroke, width] of [
    [theme.spearOutline, theme.spearShaftWidth + 6],
    [theme.spartanBronze, theme.spearShaftWidth],
  ] as const) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(-theme.spearLength, 0);
    ctx.lineTo(base, 0);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(head, 0);
  ctx.lineTo(head * 0.2, -half);
  ctx.lineTo(base, 0);
  ctx.lineTo(head * 0.2, half);
  ctx.closePath();
  ctx.fillStyle = theme.spartanBronze;
  ctx.strokeStyle = theme.spearOutline;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

/**
 * A cannonball in flight (the Pirate): a dark grey iron ball lit from the upper left, a small glint,
 * a lighter rim that holds it on the floor, and a short streak of grey smoke behind. Iron whoever
 * fired it; the hit's sparks are in the ship's colour.
 */
function drawCannonball(
  ctx: CanvasRenderingContext2D,
  { x, y }: { readonly x: number; readonly y: number },
  velocity: { readonly x: number; readonly y: number },
  radius: number,
): void {
  const speed = Math.hypot(velocity.x, velocity.y);
  ctx.save();
  if (speed > 0) {
    const back = theme.projectileTrail / speed;
    ctx.globalAlpha *= theme.cannonballTrailAlpha;
    ctx.beginPath();
    ctx.moveTo(x - velocity.x * back, y - velocity.y * back);
    ctx.lineTo(x, y);
    ctx.strokeStyle = theme.cannonSmokeShade;
    ctx.lineWidth = theme.projectileTrailWidth;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.globalAlpha /= theme.cannonballTrailAlpha;
  }
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fillStyle = theme.cannonballShade;
  ctx.fill();
  ctx.lineWidth = theme.cannonballRimWidth;
  ctx.strokeStyle = theme.cannonballRim;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - radius * 0.14, y - radius * 0.14, radius * 0.74, 0, TAU);
  ctx.fillStyle = theme.cannonball;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - radius * 0.36, y - radius * 0.36, radius * 0.2, 0, TAU);
  ctx.fillStyle = theme.cannonballGlint;
  ctx.fill();
  ctx.restore();
}

/** Behind a flying boomerang, two faint copies of it a little back in its spin: how far, how faint. */
const SPIN_COPIES = [
  [0.9, 0.18],
  [0.45, 0.35],
] as const;

/**
 * A boomerang in flight (ADR 0043; its look, ADR 0100 addendum "the Boomerang, painted"): the one
 * its ball holds, spinning a full turn every few sim ticks, with two faint copies a little back in
 * its spin. Reduced motion: no copies.
 */
function drawFlyingBoomerang(
  ctx: CanvasRenderingContext2D,
  { x, y }: { readonly x: number; readonly y: number },
  radius: number,
  tick: number,
  still: boolean,
): void {
  const scale = radius * theme.boomerangFlightScale;
  const spin = ((tick % theme.boomerangSpinTicks) / theme.boomerangSpinTicks) * Math.PI * 2;
  const painter: Painter = ctx;
  for (const [back, alpha] of still ? [] : SPIN_COPIES) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.rotate(spin - back);
    drawBoomerang(painter, scale, true, true);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  drawBoomerang(painter, scale, true, true);
  ctx.restore();
}

/** A burst of short rays at each recent hit, growing and fading as its strength falls. */
export function drawSparks(ctx: CanvasRenderingContext2D, sparks: readonly Spark[]): void {
  ctx.save();
  ctx.strokeStyle = theme.sparkColor;
  ctx.lineWidth = theme.sparkWidth;
  ctx.lineCap = 'round';
  for (const { point, strength } of sparks) {
    // Rays start a third of the way out and grow to full length as the spark fades.
    const reach =
      theme.sparkInner + (theme.sparkOuter - theme.sparkInner) * (0.35 + 0.65 * (1 - strength));
    ctx.globalAlpha = strength;
    for (let i = 0; i < theme.sparkRays; i++) {
      const angle = (i / theme.sparkRays) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      ctx.beginPath();
      ctx.moveTo(point.x + cos * theme.sparkInner, point.y + sin * theme.sparkInner);
      ctx.lineTo(point.x + cos * reach, point.y + sin * reach);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Every locked aim in the world, as a thin laser line, and each laser just fired, held a beat as a
 * fading trace (ADR 0100). Drawn under the balls.
 */
export function drawAimLines(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  traces: readonly TraceMark[] = [],
): void {
  for (const trace of traces) {
    ctx.save();
    drawTrace(ctx, trace);
    ctx.restore();
  }
  for (const ball of world.balls) {
    const line = aimLineOf(ball, world.tick, world.arena.size);
    if (line === undefined) continue;
    ctx.save();
    ctx.globalAlpha = laserAlpha(line.progress);
    ctx.strokeStyle = theme.sniperLaser;
    ctx.lineWidth = theme.laserWidth;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(line.from.x, line.from.y);
    ctx.lineTo(line.to.x, line.to.y);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Every Magnet's pull in progress (ADR 0026), as a dashed line from it to the ball it pulls: the
 * nearest enemy ball, the same one `steer` turns. Drawn under the balls, like the laser.
 */
export function drawPullLines(ctx: CanvasRenderingContext2D, world: WorldState): void {
  for (const ball of world.balls) {
    if (ball.health <= 0 || !isPulling(ball, world.tick)) continue;
    const target = nearestEnemy(ball, world.balls);
    if (target === undefined) continue;
    ctx.save();
    ctx.globalAlpha = theme.magnetPullAlpha;
    ctx.strokeStyle = theme.magnetPullLine;
    ctx.lineWidth = theme.magnetPullWidth;
    ctx.setLineDash([...theme.magnetPullDash]);
    ctx.beginPath();
    ctx.moveTo(ball.position.x, ball.position.y);
    ctx.lineTo(target.position.x, target.position.y);
    ctx.stroke();
    ctx.restore();
  }
}
