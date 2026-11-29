import { hasStatus } from '../../sim/status.ts';
import type { BallState } from '../../sim/types.ts';
import { theme } from '../theme.ts';
import { duckPose } from '../tortoise-duck.ts';
import type { BallDesign, DesignView, Painter } from './types.ts';

/** The carapace (the shell's dome) and its centre plate, as fractions of r. */
const CARAPACE = 0.76;
const PLATE = 0.3;
/**
 * A part that peeks out from under the carapace: its angle off the heading, its radius, and where
 * its centre sits ducked (hidden under the carapace) and out (just past the ball's edge, never more
 * than an icon's padding, 12% of r), as fractions of r.
 */
interface Lobe {
  readonly cos: number;
  readonly sin: number;
  readonly angle: number;
  readonly radius: number;
  readonly ducked: number;
  readonly out: number;
}
const lobe = (angle: number, radius: number, ducked: number, out: number): Lobe => ({
  cos: Math.cos(angle),
  sin: Math.sin(angle),
  angle,
  radius,
  ducked,
  out,
});
const HEAD = lobe(0, 0.27, 0.45, 0.85);
const FEET: readonly Lobe[] = [0.9, -0.9, 2.3, -2.3].map((angle) => lobe(angle, 0.15, 0.58, 0.93));
const PARTS: readonly Lobe[] = [HEAD, ...FEET];
/** The flat-topped centre plate's corners (unit), its first pointing at the head. */
const HEX: readonly (readonly [number, number])[] = [0, 1, 2, 3, 4, 5].map((k) => [
  Math.cos((k * Math.PI) / 3),
  Math.sin((k * Math.PI) / 3),
]);
/** The seams across the rim below the carapace: twelve, between the parts. */
const RIM_SEAMS: readonly (readonly [number, number])[] = Array.from({ length: 12 }, (_, k) => {
  const angle = ((k + 0.5) * Math.PI) / 6;
  return [Math.cos(angle), Math.sin(angle)];
});

/**
 * How far its head and feet are out, 0 (ducked into the shell) to 1: in while a snare or tentacle
 * holds it or it stands still; otherwise out, except through a duck (`duck`, tortoise-duck.ts),
 * when they snap in, hold and pop back out (and stay in, without moving, under reduced motion).
 */
export function peekOf(ball: BallState, duck: number | undefined, still = false): number {
  const moving = ball.velocity.x !== 0 || ball.velocity.y !== 0;
  if (!moving || hasStatus(ball, 'held')) return 0;
  return duckPose(duck, still).peek;
}

/** Where a part's centre sits, and how far its front reaches, at `peek`, as fractions of r. */
function partAt(part: Lobe, peek: number): { readonly centre: number; readonly front: number } {
  const centre = part.ducked + (part.out - part.ducked) * peek;
  return { centre, front: centre + part.radius };
}

/**
 * The body's outline: the ball's circle, with a bump round each part that reaches past its edge.
 * Each bump is the part's own circle from where it meets the ball's on one side to the other.
 */
function outline(p: Painter, view: DesignView): void {
  const r = view.radius;
  const peek = peekOf(view.ball, view.duck, view.still === true);
  // Each part out past the edge: its angle, and the half-angles where its circle meets the ball's.
  const bumps = PARTS.map((part) => {
    const { centre, front } = partAt(part, peek);
    if (front <= 1) return undefined;
    const d = centre;
    const x = (1 - part.radius * part.radius + d * d) / (2 * d);
    const y = Math.sqrt(Math.max(0, 1 - x * x));
    return { part, d, onBall: Math.atan2(y, x), onPart: Math.atan2(y, x - d) };
  })
    .filter((bump) => bump !== undefined)
    .map((bump) => ({ ...bump, from: (bump.part.angle + Math.PI * 2) % (Math.PI * 2) }))
    .sort((a, b) => a.from - b.from);
  if (bumps.length === 0) {
    p.arc(0, 0, r, 0, Math.PI * 2);
    return;
  }
  const last = bumps.at(-1);
  if (last === undefined) return;
  let at = last.from + last.onBall - Math.PI * 2;
  for (const { part, d, onBall, onPart, from } of bumps) {
    p.arc(0, 0, r, at, from - onBall);
    p.arc(d * part.cos * r, d * part.sin * r, part.radius * r, from - onPart, from + onPart);
    at = from + onBall;
  }
  p.closePath();
}

/** The rim of marginal plates between the dome and the ball's edge: darker, seams across it. */
function drawMarginals(p: Painter, r: number, accent: string): void {
  p.fillStyle = theme.tortoiseMarginal;
  p.beginPath();
  p.arc(0, 0, r, 0, Math.PI * 2);
  p.arc(0, 0, CARAPACE * r, 0, Math.PI * 2, true);
  p.fill();
  p.strokeStyle = accent;
  p.lineWidth = theme.tortoiseSeam * 0.8 * r;
  p.beginPath();
  for (const [x, y] of RIM_SEAMS) {
    p.moveTo(x * CARAPACE * r, y * CARAPACE * r);
    p.lineTo(x * r, y * r);
  }
  p.stroke();
}

/** The head and feet in its skin with a dark edge, at `peek`, claws on the feet that show. */
function drawParts(p: Painter, r: number, accent: string, peek: number): void {
  p.fillStyle = theme.tortoiseSkin;
  p.strokeStyle = accent;
  p.lineWidth = theme.tortoiseSeam * r;
  // One path for all five (they never overlap): one fill and one stroke.
  p.beginPath();
  for (const part of PARTS) {
    const { centre } = partAt(part, peek);
    const [x, y] = [centre * part.cos * r, centre * part.sin * r];
    p.moveTo(x + part.radius * r, y);
    p.arc(x, y, part.radius * r, 0, Math.PI * 2);
  }
  p.fill();
  p.stroke();
  p.lineWidth = theme.tortoiseSeam * 0.6 * r;
  p.lineCap = 'round';
  p.beginPath();
  for (const foot of FEET) {
    const { centre, front } = partAt(foot, peek);
    if (front - 0.08 < CARAPACE) continue;
    const cx = centre * foot.cos;
    const cy = centre * foot.sin;
    for (const spread of [-0.45, 0, 0.45]) {
      const ux = Math.cos(foot.angle + spread) * foot.radius;
      const uy = Math.sin(foot.angle + spread) * foot.radius;
      p.moveTo((cx + ux * 0.45) * r, (cy + uy * 0.45) * r);
      p.lineTo((cx + ux * 0.95) * r, (cy + uy * 0.95) * r);
    }
  }
  p.stroke();
}

/** A growth ring inside one outer scute, between corners `a` and `b` of the centre plate. */
function growthRing(
  p: Painter,
  r: number,
  a: readonly [number, number],
  b: readonly [number, number],
): void {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  p.moveTo(a[0] * 0.42 * r, a[1] * 0.42 * r);
  p.lineTo(a[0] * 0.66 * r, a[1] * 0.66 * r);
  p.lineTo(mx * 0.76 * r, my * 0.76 * r);
  p.lineTo(b[0] * 0.66 * r, b[1] * 0.66 * r);
  p.lineTo(b[0] * 0.42 * r, b[1] * 0.42 * r);
  p.closePath();
}

/**
 * The dome: hex scutes over the parts, a lighter centre scute, seams out to its rim, a growth ring
 * in each outer scute and a soft light across it.
 */
function drawCarapace(p: Painter, r: number, base: string, accent: string): void {
  p.fillStyle = base;
  p.beginPath();
  p.arc(0, 0, CARAPACE * r, 0, Math.PI * 2);
  p.fill();
  {
    p.save();
    p.globalAlpha *= theme.tortoiseShineAlpha;
    p.fillStyle = theme.tortoiseShine;
    p.beginPath();
    p.arc(-0.14 * r, -0.18 * r, 0.4 * r, 0, Math.PI * 2);
    p.fill();
    p.restore();
  }
  p.strokeStyle = accent;
  p.lineWidth = theme.tortoiseSeam * r;
  p.beginPath();
  p.arc(0, 0, CARAPACE * r, 0, Math.PI * 2);
  p.stroke();
  p.beginPath();
  for (const [x, y] of HEX) p.lineTo(x * PLATE * r, y * PLATE * r);
  p.closePath();
  p.fillStyle = theme.tortoiseScute;
  p.fill();
  // Spokes from the plate's corners to the dome's rim: six scutes round the centre one.
  for (const [x, y] of HEX) {
    p.moveTo(x * PLATE * r, y * PLATE * r);
    p.lineTo(x * CARAPACE * r, y * CARAPACE * r);
  }
  p.stroke();
  p.lineWidth = theme.tortoiseSeam * 0.45 * r;
  p.beginPath();
  HEX.forEach((corner, k) => {
    growthRing(p, r, corner, HEX[(k + 1) % 6] ?? corner);
  });
  p.stroke();
}

/** Its face, once the head is out past the dome: two eyes (with a glint), two nostrils. */
function drawFace(p: Painter, r: number, accent: string, peek: number): void {
  const { centre } = partAt(HEAD, peek);
  const eye = centre + 0.07;
  if (eye - 0.06 <= CARAPACE) return;
  const size = 0.065;
  p.fillStyle = accent;
  p.beginPath();
  for (const side of [-1, 1]) {
    p.moveTo((eye + size) * r, side * 0.13 * r);
    p.arc(eye * r, side * 0.13 * r, size * r, 0, Math.PI * 2);
  }
  p.fill();
  p.fillStyle = theme.tortoiseEyeShine;
  p.beginPath();
  for (const side of [-1, 1]) {
    p.moveTo((eye + 0.035) * r, side * 0.115 * r);
    p.arc((eye + 0.015) * r, side * 0.115 * r, 0.02 * r, 0, Math.PI * 2);
  }
  p.fill();
  p.fillStyle = accent;
  p.beginPath();
  for (const side of [-1, 1]) {
    p.moveTo((centre + 0.23) * r, side * 0.045 * r);
    p.arc((centre + 0.21) * r, side * 0.045 * r, 0.02 * r, 0, Math.PI * 2);
  }
  p.fill();
}

/**
 * The duck's flash as the shell cuts a hit: the dome washes with its own pale olive tint and a
 * bright rim lights round its edge, both fading over --motion-quick. Under reduced motion the rim
 * stays, steady, through the duck, with no wash.
 */
function drawDuckFlash(p: Painter, r: number, flash: number, still: boolean): void {
  if (flash <= 0) return;
  p.save();
  if (!still) {
    p.globalAlpha *= theme.tortoiseTintAlpha * flash;
    p.fillStyle = theme.tortoiseTint;
    p.beginPath();
    p.arc(0, 0, CARAPACE * r, 0, Math.PI * 2);
    p.fill();
    p.globalAlpha /= theme.tortoiseTintAlpha;
  }
  p.strokeStyle = theme.tortoiseRim;
  p.lineWidth = theme.tortoiseRimWidth * r;
  p.beginPath();
  p.arc(0, 0, (1 - theme.tortoiseRimWidth / 2) * r, 0, Math.PI * 2);
  p.stroke();
  p.restore();
}

/**
 * A tortoise from above (ADR 0091): a domed shell of hex scutes over a darker rim of marginal
 * plates, its head (eyes, nostrils) and four clawed feet in its skin peeking out from under it, the
 * head along its heading. While it moves they are out; when its shell cuts a hit it ducks
 * (tortoise-duck.ts): they snap in, the shell flashes its tint and rim, and they pop back out; a
 * stream of hits holds it in. They stay in while it is held. One drawing at every size, in fractions
 * of r (ADR 0091).
 */
export const tortoiseDesign: BallDesign = {
  facing: 'velocity',
  outline,
  draw(p, view) {
    const { radius: r, accent, base } = view;
    const still = view.still === true;
    const peek = peekOf(view.ball, view.duck, still);
    drawMarginals(p, r, accent);
    drawParts(p, r, accent, peek);
    drawCarapace(p, r, base, accent);
    drawFace(p, r, accent, peek);
    const moving = view.ball.velocity.x !== 0 || view.ball.velocity.y !== 0;
    if (moving) drawDuckFlash(p, r, duckPose(view.duck, still).flash, still);
  },
};
