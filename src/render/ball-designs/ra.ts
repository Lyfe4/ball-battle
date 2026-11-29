import { CHARGE_TICKS } from '../../sim/balls/ra.ts';
import type { BallState } from '../../sim/types.ts';
import { theme } from '../theme.ts';
import type { BallDesign, Painter } from './types.ts';

/** Its rays, one more lit for every twelfth of the charge. */
export const RAYS = 12;

const num = (ball: BallState, key: string): number | undefined => {
  const value = ball.abilityState[key];
  return typeof value === 'number' ? value : undefined;
};

/** How full Ra's flare charge is on `tick`, 0 to 1. */
export function flareCharge(ball: BallState, tick: number): number {
  const from = num(ball, 'calmFrom');
  if (from === undefined || from < 0) return 0;
  return Math.min(1, Math.max(0, (tick - from) / CHARGE_TICKS));
}

/** Ticks since its last flare, or undefined if none is still showing. */
export function sinceFlare(ball: BallState, tick: number, lasting: number): number | undefined {
  const at = num(ball, 'flaredAt');
  if (at === undefined || at < 0) return undefined;
  const since = tick - at;
  return since >= 0 && since < lasting ? since : undefined;
}

/**
 * The charge a hit just cut short, fading out over the fizzle: how many rays were lit and how much
 * of them is left. Only a charge worth seeing (a sixth or more) fizzles.
 */
export function fizzleOf(ball: BallState, tick: number): { lit: number; left: number } | undefined {
  const at = num(ball, 'lostAt');
  const lost = num(ball, 'lost') ?? 0;
  if (at === undefined || at < 0 || lost < 1 / 6) return undefined;
  const since = tick - at;
  if (since < 0 || since >= theme.raFizzleTicks) return undefined;
  return { lit: Math.floor(lost * RAYS), left: 1 - since / theme.raFizzleTicks };
}

/** The glow's pulse, 0 to 1: slow when the charge starts, about 3 a second when nearly full. */
export function chargePulse(charge: number, tick: number): number {
  const period =
    theme.raPulseSlowTicks - (theme.raPulseSlowTicks - theme.raPulseFastTicks) * charge;
  return 0.5 + 0.5 * Math.cos((2 * Math.PI * tick) / period);
}

function ray(p: Painter, r: number, i: number, reach: number, wobble: number): void {
  const half = (Math.PI / RAYS) * 0.82;
  const a = (i * Math.PI * 2) / RAYS - Math.PI / 2 + wobble;
  p.moveTo(Math.cos(a - half) * 0.48 * r, Math.sin(a - half) * 0.48 * r);
  p.lineTo(Math.cos(a) * reach * r, Math.sin(a) * reach * r);
  p.lineTo(Math.cos(a + half) * 0.48 * r, Math.sin(a + half) * 0.48 * r);
  p.closePath();
}

/** The eye in the sun: an almond under a kohl brow, a wing at its outer corner, a mark below. */
function drawEye(p: Painter, r: number, simple: boolean): void {
  p.lineWidth = (simple ? 0.09 : 0.06) * r;
  p.lineCap = 'round';
  p.lineJoin = 'round';
  p.strokeStyle = theme.raKohl;
  p.fillStyle = theme.highlight;
  p.beginPath();
  p.moveTo(-0.34 * r, 0.02 * r);
  p.quadraticCurveTo(-0.02 * r, -0.28 * r, 0.34 * r, 0.02 * r);
  p.quadraticCurveTo(0, 0.24 * r, -0.34 * r, 0.02 * r);
  p.closePath();
  p.fill();
  p.stroke();
  p.fillStyle = theme.raKohl;
  p.beginPath();
  p.arc(0.02 * r, 0.0, (simple ? 0.12 : 0.1) * r, 0, Math.PI * 2);
  p.fill();
  if (simple) return;
  p.beginPath();
  p.moveTo(-0.38 * r, -0.16 * r);
  p.quadraticCurveTo(0, -0.4 * r, 0.4 * r, -0.14 * r);
  p.moveTo(0.34 * r, 0.02 * r);
  p.lineTo(0.5 * r, 0.04 * r);
  p.moveTo(-0.06 * r, 0.16 * r);
  p.quadraticCurveTo(-0.08 * r, 0.32 * r, -0.2 * r, 0.42 * r);
  p.stroke();
}

/**
 * Ra, the sun god: a gold sun disc ringed with sharp rays, long and short, its white-hot core
 * holding a kohl-lined eye (ADR 0095).
 *
 * Its rays are its charge meter. Dim at the start, they light white-hot one by one
 * round the disc, clockwise from the top, a twelfth of the charge each, while its halo pulses faster
 * and brighter; in the last moment before the flare they shiver. When it flares the whole sun goes
 * white-hot and cools. A hit that cuts a charge short snuffs the lit rays out (and puffs, on the
 * court: ra-effects.ts).
 * Reduced motion: the meter and a steady glow, no pulse or shiver; the flash only fades.
 */
export const raDesign: BallDesign = {
  facing: 'none',
  draw(p, { ball, radius: r, accent, tick, simple, still }) {
    const reduced = still === true;
    const charge = flareCharge(ball, tick);
    const fizzle = fizzleOf(ball, tick);
    const lit = Math.floor(charge * RAYS);
    // A shiver in the last few ticks before it flares.
    const toFlare = (1 - charge) * CHARGE_TICKS;
    const shiver = !reduced && charge > 0 && toFlare < theme.raShiverTicks;
    const wobble = shiver ? (tick % 2 === 0 ? 1 : -1) * 0.05 : 0;
    const reachOf = (i: number): number => (simple || i % 2 === 0 ? 0.98 : 0.84);
    const metering = charge > 0 || fizzle !== undefined;
    // Every ray in its resting gold (dim while it meters a charge), then the lit ones white-hot.
    p.beginPath();
    for (let i = 0; i < RAYS; i += 1) ray(p, r, i, reachOf(i), wobble);
    p.fillStyle = metering ? theme.raRayDim : theme.raRay;
    p.fill();
    p.strokeStyle = accent;
    p.lineWidth = (simple ? 0.07 : 0.045) * r;
    p.lineJoin = 'round';
    p.stroke();
    if (metering) {
      p.save();
      const count = fizzle ? fizzle.lit : lit;
      p.beginPath();
      for (let i = 0; i < count; i += 1) ray(p, r, i, reachOf(i), wobble);
      if (fizzle) p.globalAlpha *= fizzle.left;
      p.fillStyle = fizzle ? theme.raFizzle : theme.raRayHot;
      p.fill();
      p.stroke();
      // The next ray warming toward lit.
      const next = charge * RAYS - lit;
      if (!fizzle && lit < RAYS && next > 0.05) {
        p.beginPath();
        ray(p, r, lit, reachOf(lit), wobble);
        p.globalAlpha *= next;
        p.fillStyle = theme.raRayHot;
        p.fill();
      }
      p.restore();
    }
    p.beginPath();
    p.arc(0, 0, 0.5 * r, 0, Math.PI * 2);
    p.fillStyle = theme.raCore;
    p.fill();
    p.lineWidth = (simple ? 0.09 : 0.06) * r;
    p.stroke();
    p.save();
    p.scale(0.9, 0.9);
    drawEye(p, r, simple);
    p.restore();
    // The flare: the whole sun white-hot, cooling.
    const flash = sinceFlare(ball, tick, theme.raFlashTicks);
    if (flash !== undefined) {
      p.save();
      p.globalAlpha *= (reduced ? 0.5 : 0.9) * (1 - flash / theme.raFlashTicks);
      p.fillStyle = theme.raRayHot;
      p.beginPath();
      p.arc(0, 0, r, 0, Math.PI * 2);
      p.fill();
      p.restore();
    }
  },
  over(p, { ball, radius: r, tick, still }) {
    const reduced = still === true;
    const charge = flareCharge(ball, tick);
    // The halo: brighter as the charge fills, pulsing faster (steady under reduced motion).
    const pulse = reduced ? 0.6 : chargePulse(charge, tick);
    const glow = charge * (0.35 + 0.65 * charge) * (0.55 + 0.45 * pulse);
    if (glow <= 0.02) return;
    p.save();
    p.globalAlpha *= Math.min(1, glow);
    p.strokeStyle = charge > 0.9 ? theme.raHaloHot : theme.raHalo;
    p.lineWidth = theme.flareGlow * r;
    p.beginPath();
    p.arc(0, 0, r * (1 + theme.flareGlow / 2), 0, Math.PI * 2);
    p.stroke();
    p.restore();
  },
};
