import { isPulling } from '../sim/balls/magnet.ts';
import { nearestEnemy } from '../sim/balls/targeting.ts';
import type { DefinitionLookup, WorldState } from '../sim/types.ts';
import { aimLineOf, laserAlpha } from './aim-line.ts';
import { ownerColor } from './ball-colors.ts';
import type { Spark } from './effects.ts';
import type { BallDesign, Painter } from './ball-designs/types.ts';
import { drawTrace } from './draw-hit-marks.ts';
import type { TraceMark } from './hit-marks.ts';
import { designOf } from './looks.ts';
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
    const owner = world.balls.find((ball) => ball.id === projectile.ownerId);
    const design = owner === undefined ? undefined : designOf(owner.definitionId);
    if (projectile.returning !== undefined) {
      const flying = design?.flying;
      if (flying !== undefined) {
        drawFlyingShot(ctx, flying, projectile.position, projectile.radius, world.tick, still);
      }
      continue;
    }

    const { x, y } = projectile.position;
    const speed = Math.hypot(projectile.velocity.x, projectile.velocity.y);
    const shot = design?.shot;
    if (shot === 'spear' && speed > 0) {
      drawSpear(ctx, projectile.position, projectile.velocity, projectile.radius);
      continue;
    }
    // The Pirate's cannonballs are grey iron (ADR 0105 addendum of 2026-12-06): a grey smoke
    // streak, a dark body with a lighter rim that keeps 3:1 on the floor, lit from the upper left
    // with a small glint; the hit's sparks keep the ship's colour.
    const iron = shot === 'cannonball';
    if (speed > 0) {
      const back = theme.projectileTrail / speed;
      ctx.beginPath();
      ctx.moveTo(x - projectile.velocity.x * back, y - projectile.velocity.y * back);
      ctx.lineTo(x, y);
      ctx.strokeStyle = iron ? theme.cannonSmokeShade : color;
      ctx.lineWidth = theme.projectileTrailWidth;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    const r = projectile.radius;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = iron ? theme.cannonballShade : color;
    ctx.fill();
    if (!iron) continue;
    ctx.lineWidth = theme.cannonballRimWidth;
    ctx.strokeStyle = theme.cannonballRim;
    ctx.stroke();
    for (const [at, size, fill] of [
      [0.14, 0.74, theme.cannonball],
      [0.36, 0.2, theme.cannonballGlint],
    ] as const) {
      ctx.beginPath();
      ctx.arc(x - r * at, y - r * at, r * size, 0, TAU);
      ctx.fillStyle = fill;
      ctx.fill();
    }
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
function drawFlyingShot(
  ctx: CanvasRenderingContext2D,
  draw: NonNullable<BallDesign['flying']>,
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
    draw(painter, scale);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  draw(painter, scale);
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
