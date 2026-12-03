// Where a hit's sparks start and the way they fly (hits.ts, ADR 0100 addendum on hit effects v3):
// off the far side of the ball that was hit, a bump's on the line through both centres, a shot's
// or a bite's where its line of travel leaves the ball, and kept where they can be seen on the
// court. Pure numbers, no canvas.
import { ARENA_SIZE, DT } from '../sim/constants.ts';
import type { BallState, Vec2 } from '../sim/types.ts';
import { clamp01 } from './curves.ts';

/** Where a hit's sparks leave from and the way they fly (a unit vector). */
export interface SparkStart {
  readonly origin: Vec2;
  readonly dir: Vec2;
}

const unit = (x: number, y: number): Vec2 => {
  const length = Math.hypot(x, y);
  return length === 0 ? { x: 0, y: -1 } : { x: x / length, y: y / length };
};

/** Sparks starting this close to a wall and flying at it would be lost in it. */
const WALL_ROOM = 120;

/**
 * A bump's sparks where they can be seen: a ball pinned on a wall would throw them off its far side
 * into the wall, out of sight. They start mirrored back across a wall they would pass, and near a
 * wall they glance along it, a little away from it, as if they skidded off it.
 */
export function keptOnCourt(spark: SparkStart): SparkStart {
  // Mirrored back across a wall it would start past, origin and way both.
  const mirror = (at: number, dir: number): [number, number] =>
    at < 0 ? [-at, -dir] : at > ARENA_SIZE ? [2 * ARENA_SIZE - at, -dir] : [at, dir];
  const [x, sx] = mirror(spark.origin.x, spark.dir.x);
  const [y, sy] = mirror(spark.origin.y, spark.dir.y);
  // The wall it would fly into, per axis: -1 the one at 0, 1 the one at ARENA_SIZE, 0 none.
  const wall = (at: number, dir: number) =>
    at < WALL_ROOM && dir < 0 ? -1 : at > ARENA_SIZE - WALL_ROOM && dir > 0 ? 1 : 0;
  const wx = wall(x, sx);
  const wy = wall(y, sy);
  if (wx === 0 && wy === 0) return { origin: { x, y }, dir: { x: sx, y: sy } };
  // Along the wall (or out of a corner), a little away from it.
  const along = (w: number, other: number) => (w !== 0 ? -0.3 * w : other >= 0 ? 1 : -1);
  const dx = along(wx, sx);
  const dy = along(wy, sy);
  const length = Math.sqrt(dx * dx + dy * dy);
  return { origin: { x, y }, dir: { x: dx / length, y: dy / length } };
}

/**
 * A shot's (or a bite's) sparks, like a bump's: out of the far side of the ball it struck, from the
 * point where its line of travel leaves the ball, flying on along that line. The line runs from
 * where the shot was a tick before to the point it struck (its velocity if it had not moved, as it
 * may not have); without the shot, from the point through the ball's centre. The ball's centre at
 * the moment of the hit is where it was a tick before, moved on by its velocity as far into the
 * tick as the shot had come, as the sim sweeps it. Every origin sits on the line however that
 * estimate errs: it only says how far along.
 */
export function throughBall(
  point: Vec2,
  shot: { readonly position: Vec2; readonly velocity: Vec2 } | undefined,
  ball: BallState | undefined,
): SparkStart {
  const fromX = point.x - (shot?.position.x ?? point.x);
  const fromY = point.y - (shot?.position.y ?? point.y);
  const travelled = Math.hypot(fromX, fromY);
  const perTick = shot === undefined ? 0 : Math.hypot(shot.velocity.x, shot.velocity.y) * DT;
  const s = perTick > 0 ? clamp01(travelled / perTick) : 0;
  const centre =
    ball === undefined
      ? undefined
      : {
          x: ball.position.x + ball.velocity.x * DT * s,
          y: ball.position.y + ball.velocity.y * DT * s,
        };
  const dir =
    travelled > 1e-6
      ? unit(fromX, fromY)
      : shot !== undefined && perTick > 0
        ? unit(shot.velocity.x, shot.velocity.y)
        : centre !== undefined
          ? unit(centre.x - point.x, centre.y - point.y)
          : { x: 0, y: -1 };
  if (centre === undefined || ball === undefined) return { origin: point, dir };
  // Along the line, the point nearest the centre, then on to where the line leaves the ball.
  const toCentreX = centre.x - point.x;
  const toCentreY = centre.y - point.y;
  const nearest = toCentreX * dir.x + toCentreY * dir.y;
  const off = toCentreX * toCentreX + toCentreY * toCentreY - nearest * nearest;
  const reach = Math.max(0, nearest + Math.sqrt(Math.max(0, ball.radius * ball.radius - off)));
  return keptOnCourt({ origin: { x: point.x + dir.x * reach, y: point.y + dir.y * reach }, dir });
}
