// A Hydra's new head on the court (ADR 0096): three hissing slash strokes by
// the head as it bursts out, and scales shaken off the body flying out and falling. Read from sim
// state only (ADR 0007). Reduced motion: none (the head is simply there).
import type { WorldState } from '../sim/types.ts';
import { headAt, headsOf, sinceGrew } from './ball-designs/hydra-heads.ts';
import { theme } from './theme.ts';
import { TAU } from './circle.ts';

const scatter = (i: number): number => {
  const x = Math.sin(i * 39.346 + 0.5) * 43758.5453;
  return x - Math.floor(x);
};

/** Every Hydra growing a head right now: the slash and the flying scales. */
export function drawHydraGrowth(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  still: boolean,
): void {
  if (still) return;
  for (const ball of world.balls) {
    if (typeof ball.abilityState['grown'] !== 'number' || ball.health <= 0) continue;
    const since = sinceGrew(ball, world.tick, theme.hydraBurstTicks);
    if (since === undefined) continue;
    const t = (since + 1) / theme.hydraBurstTicks;
    const count = Math.min(5, headsOf(ball));
    const [hx, hy] = headAt(count, count - 1, world.tick, true);
    const x = ball.position.x + hx * ball.radius;
    const y = ball.position.y + hy * ball.radius;
    const out = Math.atan2(hy, hx === 0 ? 0.01 : hx);
    ctx.save();
    // The hiss: three curved slashes fanned out beyond the head, quick and gone.
    if (t < 0.6) {
      const slash = 1 - t / 0.6;
      ctx.strokeStyle = theme.hydraSlash;
      ctx.lineCap = 'round';
      ctx.lineWidth = 6 * slash + 1;
      ctx.globalAlpha = slash;
      for (const k of [-1, 0, 1]) {
        const a = out + k * 0.32;
        const near = ball.radius * (0.55 + 0.25 * t);
        const far = near + 36;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * near, y + Math.sin(a) * near);
        ctx.quadraticCurveTo(
          x + Math.cos(a + 0.18) * (near + far) * 0.5,
          y + Math.sin(a + 0.18) * (near + far) * 0.5,
          x + Math.cos(a) * far,
          y + Math.sin(a) * far,
        );
        ctx.stroke();
      }
    }
    // Scales shaken loose: small diamonds flying out from the body and falling away.
    ctx.fillStyle = theme.hydraFleck;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * TAU + scatter(i) * 0.5;
      const go = ball.radius * (0.9 + 1.1 * t * (0.6 + 0.6 * scatter(i + 4)));
      const px = ball.position.x + Math.cos(a) * go;
      const py = ball.position.y + Math.sin(a) * go + 40 * t * t;
      const s = 6 * (1 - t) + 2;
      ctx.globalAlpha = 1 - t;
      ctx.beginPath();
      ctx.moveTo(px, py - s);
      ctx.lineTo(px + s * 0.7, py);
      ctx.lineTo(px, py + s);
      ctx.lineTo(px - s * 0.7, py);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
