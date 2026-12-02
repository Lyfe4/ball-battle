import type { DefinitionLookup, WorldState } from '../sim/types.ts';
import { ownerColor } from './ball-colors.ts';
import { BALL_DESIGNS } from './ball-designs/index.ts';
import { boltPoints, burnLook, strikeProgress } from './zone-geometry.ts';
import type { Strike } from './effects.ts';
import { drawBlast, drawBomb } from './bombs.ts';
import { drawSnare, drawTrapSnap, isSnare } from './snares.ts';
import { theme } from './theme.ts';

/**
 * Pending zones, drawn under the balls so they never hide one. Each is a faint area in its
 * owner's colour with an inner disk that fills to the edge as the strike approaches, so viewers
 * can read when it will hit, and an outline that pulses with the sim tick. Reads state only.
 */
export function drawZones(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  definitions: DefinitionLookup,
  reducedMotion = false,
): void {
  const pulse = 0.5 + 0.5 * Math.cos((world.tick * 2 * Math.PI) / theme.zonePulsePeriodTicks);
  for (const zone of world.zones) {
    if (zone.endTick !== undefined) {
      drawBurn(ctx, zone, world.tick);
      continue;
    }
    if (isSnare(zone)) {
      drawSnare(ctx, zone, ownerColor(world.balls, definitions, zone.ownerId), world.tick);
      continue;
    }
    if (zone.trigger !== undefined) {
      drawBomb(ctx, zone, ownerColor(world.balls, definitions, zone.ownerId), world.tick);
      continue;
    }
    const { x, y } = zone.position;
    const color = ownerColor(world.balls, definitions, zone.ownerId);
    const progress = strikeProgress(zone, world.tick);
    ctx.save();
    ctx.fillStyle = color;

    ctx.globalAlpha = theme.zoneAreaAlpha;
    ctx.beginPath();
    ctx.arc(x, y, zone.radius, 0, Math.PI * 2);
    ctx.fill();

    if (progress > 0) {
      ctx.globalAlpha = theme.zoneFillAlpha;
      ctx.beginPath();
      ctx.arc(x, y, zone.radius * progress, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha =
      theme.zonePulseMinAlpha + (theme.zonePulseMaxAlpha - theme.zonePulseMinAlpha) * pulse;
    ctx.strokeStyle = color;
    ctx.lineWidth = theme.zoneOutlineWidth;
    ctx.beginPath();
    ctx.arc(x, y, zone.radius - theme.zoneOutlineWidth / 2, 0, Math.PI * 2);
    ctx.stroke();
    const owner = world.balls.find((ball) => ball.id === zone.ownerId);
    if (owner !== undefined && BALL_DESIGNS.get(owner.definitionId)?.strike === undefined) {
      drawLanding(ctx, zone, world.tick, reducedMotion);
    }
    ctx.restore();
  }
}

/**
 * A lightning circle's last moment (ADR 0100): for its last zoneEdgeTicks, white marks round its
 * edge tick inward to the strike, so the moment to be out reads before it lands. With reduced
 * motion they hold their length and fade in.
 */
function drawLanding(
  ctx: CanvasRenderingContext2D,
  zone: WorldState['zones'][number],
  tick: number,
  still: boolean,
): void {
  const left = zone.strikeTick - tick;
  if (left > theme.zoneEdgeTicks || left < 0) return;
  const near = 1 - left / theme.zoneEdgeTicks;
  const { x, y } = zone.position;
  const outer = zone.radius;
  const inner = outer * (1 - theme.zoneEdgeLength * (still ? 1 : near));
  ctx.globalAlpha = still ? near : 0.5 + 0.5 * near;
  ctx.strokeStyle = theme.zoneEdgeColor;
  ctx.lineWidth = theme.zoneEdgeWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let index = 0; index < theme.zoneEdgeMarks; index++) {
    const angle = (index / theme.zoneEdgeMarks) * Math.PI * 2;
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    ctx.moveTo(x + ux * outer, y + uy * outer);
    ctx.lineTo(x + ux * Math.min(inner, outer - 2), y + uy * Math.min(inner, outer - 2));
  }
  ctx.stroke();
}

/**
 * A lasting zone, the Inferno's burning patch (ADR 0034): a small ember growing while it catches,
 * then a warm disc that flares on every burn and fades as it burns out. Under the balls, like every
 * zone.
 */
function drawBurn(
  ctx: CanvasRenderingContext2D,
  zone: WorldState['zones'][number],
  tick: number,
): void {
  const { caught, life, glow } = burnLook(zone, tick, theme.burnPulseTicks);
  const { x, y } = zone.position;
  ctx.save();
  ctx.fillStyle = theme.burnFill;
  if (caught < 1) {
    ctx.globalAlpha = theme.burnAlpha * caught;
    ctx.beginPath();
    ctx.arc(x, y, zone.radius * 0.4 * caught, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  const fade = 0.5 + 0.5 * life;
  ctx.globalAlpha = (theme.burnAlpha + (theme.burnPulseAlpha - theme.burnAlpha) * glow) * fade;
  ctx.beginPath();
  ctx.arc(x, y, zone.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = fade;
  ctx.strokeStyle = theme.burnEdge;
  ctx.lineWidth = theme.burnEdgeWidth;
  ctx.beginPath();
  ctx.arc(x, y, zone.radius - theme.burnEdgeWidth / 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** A clean ring that sweeps out from part-way to the zone's edge as it fades. */
function drawShockwave(
  ctx: CanvasRenderingContext2D,
  position: Strike['position'],
  radius: number,
  strength: number,
): void {
  const start = theme.shockwaveStart;
  const ring = radius * (start + (1 - start) * (1 - strength)) - theme.shockwaveWidth / 2;
  ctx.save();
  ctx.globalAlpha = strength;
  ctx.strokeStyle = theme.shockwaveRing;
  ctx.lineWidth = theme.shockwaveWidth;
  ctx.beginPath();
  ctx.arc(position.x, position.y, Math.max(0, ring), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Zones that just struck, in the style of their owner's design: by default a fading flash over the
 * area and a lightning bolt down to its centre (a miss: a scorch and a thin bolt, ADR 0100); a shockwave is a clean ring sweeping out to the
 * zone's edge.
 */
export function drawStrikes(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  strikes: readonly Strike[],
  definitions: DefinitionLookup,
  reducedMotion: boolean,
): void {
  for (const strike of strikes) {
    const { zoneId, ownerId, position, radius, strength } = strike;
    const owner = world.balls.find((ball) => ball.id === ownerId);
    const style = owner === undefined ? undefined : BALL_DESIGNS.get(owner.definitionId)?.strike;
    if (style === 'blast') {
      drawBlast(ctx, strike);
      continue;
    }
    if (style === 'snap') {
      drawTrapSnap(ctx, strike, ownerColor(world.balls, definitions, ownerId), reducedMotion);
      continue;
    }
    if (style === 'shockwave') {
      drawShockwave(ctx, position, radius, strength);
      continue;
    }
    // A burning patch shows its burns itself (drawBurn): no flash or bolt.
    if (style === 'burn') continue;
    if (!strike.hit) {
      drawMiss(ctx, strike);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = strength * theme.strikeFlashMaxAlpha;
    ctx.fillStyle = theme.strikeFlash;
    ctx.beginPath();
    ctx.arc(position.x, position.y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = strength;
    drawBolt(ctx, zoneId, position, theme.boltWidth);
    ctx.restore();
  }
}

function drawBolt(
  ctx: CanvasRenderingContext2D,
  zoneId: string,
  position: Strike['position'],
  width: number,
): void {
  ctx.strokeStyle = theme.boltColor;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  boltPoints(zoneId, position).forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.stroke();
}

/**
 * A strike that hit nothing (ADR 0100): a thin bolt into the empty ground and a scorch where it
 * landed, the circle's edge fading; no flash over the circle, which says "something was hit".
 * Nothing moves, so reduced motion draws it the same.
 */
function drawMiss(ctx: CanvasRenderingContext2D, strike: Strike): void {
  const { zoneId, position, radius, strength } = strike;
  ctx.save();
  ctx.globalAlpha = Math.min(1, strength * 1.5);
  ctx.fillStyle = theme.scorch;
  ctx.beginPath();
  ctx.ellipse(
    position.x,
    position.y,
    theme.scorchRadius,
    theme.scorchRadius * 0.7,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.globalAlpha = strength * theme.missRingAlpha;
  ctx.strokeStyle = theme.boltColor;
  ctx.lineWidth = theme.missRingWidth;
  ctx.beginPath();
  ctx.arc(position.x, position.y, radius - theme.missRingWidth / 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = strength * theme.missBoltAlpha;
  drawBolt(ctx, zoneId, position, theme.missBoltWidth);
  ctx.restore();
}
