// The Banshee's wail on the court (ADR 0075): a pale glow swelling round it as it draws breath,
// then the wail's ring sweeping out to its reach (WAIL_RADIUS, from its centre: any ball the ring
// touches is hit) and dying away. Under the balls, like a zone. Reads sim state only, so it moves
// only as the sim's clock does; with reduced motion the ring appears at its reach and fades there.
import type { WorldState } from '../sim/types.ts';
import { wailMomentOf } from './ball-designs/banshee-wail.ts';
import { wailRingRadius } from './rings.ts';
import { theme } from './theme.ts';
import { fillCircle, strokeCircle } from './circle.ts';

/** Every live Banshee's breath and wail. Drawn under the balls. */
export function drawWails(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  reducedMotion: boolean,
): void {
  for (const ball of world.balls) {
    if (ball.health <= 0) continue;
    const moment = wailMomentOf(ball, world.tick);
    if (moment === undefined) continue;
    const { x, y } = ball.position;
    ctx.save();
    ctx.fillStyle = theme.bansheeWail;
    if (moment.breath > 0) {
      ctx.globalAlpha = theme.bansheeBreathAlpha * moment.breath;
      fillCircle(ctx, x, y, ball.radius * (1 + theme.bansheeBreathGrowth * moment.breath));
    }
    if (moment.wail > 0) {
      // The sweep takes the first share of the wail's time; the rest it fades at full reach.
      const since = (1 - moment.wail) * theme.bansheeWailTicks;
      const radius = wailRingRadius(ball.radius, since, reducedMotion);
      ctx.strokeStyle = theme.bansheeWail;
      ctx.globalAlpha = moment.wail;
      ctx.lineWidth = theme.bansheeRingWidth;
      strokeCircle(ctx, x, y, radius);
      ctx.globalAlpha = moment.wail * theme.bansheeEchoAlpha;
      ctx.lineWidth = theme.bansheeRingWidth / 2;
      strokeCircle(ctx, x, y, radius * theme.bansheeEchoShare);
    }
    ctx.restore();
  }
}
