import { WAVE_EVERY_TICKS } from '../../sim/balls/poseidon.ts';
import type { BallState } from '../../sim/types.ts';
import { theme } from '../theme.ts';
import { chargeFraction } from './state.ts';
import type { BallDesign, Painter } from './types.ts';
import { TAU } from '../circle.ts';

/** How high the tide in the ball stands on `tick`: low after a wave, full as the next comes. */
export function tideOf(ball: BallState, tick: number): number {
  const next = ball.abilityState['nextWave'];
  return typeof next === 'number' ? chargeFraction(next, tick, WAVE_EVERY_TICKS) : 0;
}

/** A wave line across the ball at height y (fractions of r), its crests curling. */
function wavePath(p: Painter, r: number, y: number, crests: number): void {
  const step = 2 / crests;
  p.moveTo(-1.1 * r, y * r);
  for (let i = 0; i < crests; i += 1) {
    const x0 = -1 + i * step;
    p.quadraticCurveTo((x0 + step * 0.25) * r, (y - 0.16) * r, (x0 + step * 0.5) * r, y * r);
    p.quadraticCurveTo((x0 + step * 0.75) * r, (y + 0.1) * r, (x0 + step) * r, y * r);
  }
}

/** How far the trident leans, clockwise from upright (radians): its points to the upper right. */
const LEAN = 0.42;
/** Where the trident's crossbar sits off the middle, so the leaning emblem is centred (fractions of r). */
const SHIFT: readonly [number, number] = [-0.12, 0.13];

/**
 * The trident's right half as one outline, upright, from the foot of the shaft to the centre
 * prong's point, in fractions of r (y down): a slim shaft, the crossbar's underside sweeping out
 * and up to the right prong, up its outer side to a barb flaring out and down, its point, back down
 * past an inward barb, along the crossbar's top, and up the centre prong past its barb. The left
 * half mirrors it: one closed shape, one fill, one even outline, no lines crossing at the joins.
 * `w` thickens it at phone size.
 */
function tridentRight(w: number): (readonly [number, number])[] {
  return [
    [0.045 * w, 0.74],
    [0.045 * w, -0.27],
    [0.24, -0.3],
    [0.37 + 0.04 * w, -0.42],
    [0.37 + 0.04 * w, -0.6],
    [0.52, -0.54],
    [0.37, -0.84],
    [0.24, -0.54],
    [0.37 - 0.04 * w, -0.6],
    [0.37 - 0.04 * w, -0.47],
    [0.22, -0.4],
    [0.04 * w, -0.37],
    [0.04 * w, -0.66],
    [0.13, -0.61],
  ];
}
/** The centre prong's point. */
const TRIDENT_TIP = -0.93;

/**
 * The trident, leaning: polished gold with a dark bronze outline, a highlight down the light side
 * of the shaft and centre prong, and a small band (a collar with a gem) where the shaft meets the
 * crossbar.
 */
function drawTrident(p: Painter, r: number, simple: boolean): void {
  const w = simple ? 1.75 : 1.3;
  const right = tridentRight(w);
  p.save();
  p.translate(SHIFT[0] * r, SHIFT[1] * r);
  p.rotate(LEAN);
  p.beginPath();
  right.forEach(([x, y], index) => {
    if (index === 0) p.moveTo(x * r, y * r);
    else p.lineTo(x * r, y * r);
  });
  p.lineTo(0, TRIDENT_TIP * r);
  for (const [x, y] of [...right].reverse()) p.lineTo(-x * r, y * r);
  p.closePath();
  p.fillStyle = theme.poseidonGold;
  p.fill();
  p.strokeStyle = theme.poseidonBronze;
  p.lineWidth = (simple ? 0.06 : 0.035) * r;
  p.lineJoin = 'miter';
  p.stroke();
  // The shine: a thin bright line down the light side of the shaft and the centre prong.
  if (!simple) {
    p.strokeStyle = theme.poseidonShine;
    p.lineWidth = 0.018 * r;
    p.lineCap = 'round';
    p.beginPath();
    p.moveTo(-0.018 * r, 0.66 * r);
    p.lineTo(-0.018 * r, -0.2 * r);
    p.moveTo(-0.015 * r, -0.42 * r);
    p.lineTo(-0.015 * r, -0.74 * r);
    p.moveTo(0.35 * r, -0.48 * r);
    p.lineTo(0.35 * r, -0.66 * r);
    p.moveTo(-0.39 * r, -0.48 * r);
    p.lineTo(-0.39 * r, -0.66 * r);
    p.stroke();
  }
  // The collar under the crossbar, with a small gem at its front.
  p.beginPath();
  p.rect(-0.075 * w * r, -0.27 * r, 0.15 * w * r, 0.075 * r);
  p.fillStyle = theme.poseidonGold;
  p.fill();
  p.strokeStyle = theme.poseidonBronze;
  p.lineWidth = (simple ? 0.05 : 0.03) * r;
  p.stroke();
  p.beginPath();
  p.moveTo(0, -0.268 * r);
  p.lineTo(0.035 * r, -0.232 * r);
  p.lineTo(0, -0.196 * r);
  p.lineTo(-0.035 * r, -0.232 * r);
  p.closePath();
  p.fillStyle = theme.poseidonGem;
  p.fill();
  p.restore();
}

/**
 * Poseidon: a deep-blue ball, the sea standing in its lower half, a slim gold trident leaning
 * through it, the water swirling round the shaft where it goes under. The sea is its tide: it
 * sinks after each wave and rises toward the brim as the next nears, so a watcher can see the wave
 * coming. The trident never turns.
 */
export const poseidonDesign: BallDesign = {
  facing: 'none',
  draw(p, { ball, radius: r, tick, simple }) {
    // The tide: from just under the middle at a wave to well up the ball before the next.
    const tide = tideOf(ball, tick);
    const level = 0.62 - 0.5 * tide;
    const crests = simple ? 2 : 3;
    const sea = (alpha: number): void => {
      p.beginPath();
      wavePath(p, r, level, crests);
      p.lineTo(1.1 * r, 1.1 * r);
      p.lineTo(-1.1 * r, 1.1 * r);
      p.closePath();
      p.save();
      p.globalAlpha *= alpha;
      p.fillStyle = theme.poseidonDeep;
      p.fill();
      p.restore();
    };
    p.save();
    p.beginPath();
    p.arc(0, 0, r, 0, TAU);
    p.clip();
    sea(1);
    p.restore();
    drawTrident(p, r, simple);
    p.save();
    p.beginPath();
    p.arc(0, 0, r, 0, TAU);
    p.clip();
    // The water over the shaft below the line, so it goes under, then the foam line.
    sea(0.55);
    p.beginPath();
    wavePath(p, r, level, crests);
    p.strokeStyle = theme.poseidonFoam;
    p.lineWidth = (simple ? 0.1 : 0.07) * r;
    p.lineCap = 'round';
    p.stroke();
    // The swirl where the shaft meets the water: a ring of foam round it and a curl off to the side.
    const sx = SHIFT[0] - (level - SHIFT[1]) * Math.tan(LEAN);
    p.lineWidth = (simple ? 0.08 : 0.05) * r;
    p.beginPath();
    p.save();
    p.translate(sx * r, (level + 0.03) * r);
    p.scale(1, 0.32);
    p.arc(0, 0, 0.2 * r, 0.15, Math.PI - 0.15);
    p.restore();
    p.moveTo((sx + 0.2) * r, (level + 0.05) * r);
    p.quadraticCurveTo((sx + 0.36) * r, (level + 0.12) * r, (sx + 0.3) * r, (level + 0.2) * r);
    p.quadraticCurveTo((sx + 0.22) * r, (level + 0.25) * r, (sx + 0.2) * r, (level + 0.16) * r);
    if (!simple) {
      p.moveTo((sx - 0.24) * r, (level + 0.1) * r);
      p.quadraticCurveTo((sx - 0.36) * r, (level + 0.18) * r, (sx - 0.26) * r, (level + 0.26) * r);
    }
    p.stroke();
    p.restore();
  },
};
