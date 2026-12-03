import { DROP_EVERY_TICKS } from '../../sim/balls/inferno.ts';
import { flame, flicker } from '../fire-shapes.ts';
import { theme } from '../theme.ts';
import type { Painter } from './types.ts';
import type { BallDesign } from './types.ts';

/** How far toward its next drop, 0 just dropped to 1 dropping: the core's swell. */
export function dropBuild(tick: number): number {
  const into = ((tick % DROP_EVERY_TICKS) + DROP_EVERY_TICKS) % DROP_EVERY_TICKS;
  return into / DROP_EVERY_TICKS;
}

/** Three tongues as one layer: the middle tallest, the sides lower and leaning out. */
function tongues(
  p: Painter,
  r: number,
  scale: number,
  tick: number,
  phase: number,
  still: boolean,
) {
  const f = (k: number) => (still ? 0.5 : flicker(tick, 9 + k * 2, phase + k * 5));
  const s = r * scale;
  p.save();
  p.translate(0, 0.5 * r);
  flame(p, 0.34 * s, (0.95 + 0.12 * f(0)) * s, -0.06 * s);
  p.translate(-0.26 * s, 0.06 * s);
  flame(p, 0.22 * s, (0.58 + 0.1 * f(1)) * s, -0.12 * s);
  p.translate(0.52 * s, 0.02 * s);
  flame(p, 0.22 * s, (0.62 + 0.1 * f(2)) * s, 0.12 * s);
  p.restore();
}

/**
 * A fire (ADR 0100 addendum "the Inferno, layered"): a warm glow inside the ball's edge, three
 * layers of flame (ember red, orange, amber), each a middle tongue and two leaning out, round a
 * white-hot core, with embers rising off the tips. The flames flicker and the inner layer and core
 * swell toward each patch it drops (every 26 ticks), shrinking back as one drops. At phone size,
 * no embers. Reduced motion: the flames hold still at their middle height, the core keeps its
 * middle size and no embers rise.
 */
export const infernoDesign: BallDesign = {
  facing: 'none',
  strike: 'burn',
  draw(p, { radius: r, tick, still, simple }) {
    const moving = still !== true;
    p.save();
    p.globalAlpha *= theme.infernoGlowAlpha;
    p.strokeStyle = theme.fireOrange;
    p.lineWidth = 0.22 * r;
    p.beginPath();
    p.arc(0, 0, 0.88 * r, 0, Math.PI * 2);
    p.stroke();
    p.restore();
    const swell = 0.75 + 0.25 * (moving ? dropBuild(tick) : 0.5);
    p.fillStyle = theme.fireEmber;
    tongues(p, r, 1, tick, 0, !moving);
    p.fillStyle = theme.fireOrange;
    tongues(p, r, 0.74, tick, 4, !moving);
    p.fillStyle = theme.fireAmber;
    tongues(p, r, 0.5 * swell, tick, 8, !moving);
    p.fillStyle = theme.fireCore;
    p.beginPath();
    p.arc(0, 0.42 * r, 0.16 * r * swell, 0, Math.PI * 2);
    p.fill();
    if (simple || !moving) return;
    // Embers rising from the tips toward the top, fading as they go.
    p.fillStyle = theme.infernoHeart;
    for (let k = 0; k < 3; k++) {
      const t = ((tick + k * 11) % 33) / 33;
      p.save();
      p.globalAlpha *= 1 - t;
      p.beginPath();
      const x = (k - 1) * 0.28 * r + Math.sin(t * 6 + k) * 0.06 * r;
      p.arc(x, -0.35 * r - t * 0.45 * r, 0.05 * r, 0, Math.PI * 2);
      p.fill();
      p.restore();
    }
  },
};
