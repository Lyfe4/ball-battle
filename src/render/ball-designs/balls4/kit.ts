// Drawing helpers shared by the balls4 designs (Golem, Pirate, Scorpion, Mole, Trickster). Only Painter calls (no gradients, no text), so each
// design ports into src/render/ball-designs as it is.
import type { Painter } from '../types.ts';

export type Pt = readonly [number, number];
export const TAU = Math.PI * 2;

/** A closed polygon path in fractions of r. */
export function poly(p: Painter, r: number, pts: readonly Pt[], close = true): void {
  p.beginPath();
  pts.forEach(([x, y], i) => {
    if (i === 0) p.moveTo(x * r, y * r);
    else p.lineTo(x * r, y * r);
  });
  if (close) p.closePath();
}

export function fillPoly(
  p: Painter,
  r: number,
  pts: readonly Pt[],
  color: string,
  alpha = 1,
): void {
  const a = p.globalAlpha;
  p.globalAlpha = a * alpha;
  poly(p, r, pts);
  p.fillStyle = color;
  p.fill();
  p.globalAlpha = a;
}

export function strokePoly(
  p: Painter,
  r: number,
  pts: readonly Pt[],
  color: string,
  width: number,
  close = false,
  alpha = 1,
): void {
  const a = p.globalAlpha;
  p.globalAlpha = a * alpha;
  poly(p, r, pts, close);
  p.strokeStyle = color;
  p.lineWidth = width * r;
  p.lineJoin = 'round';
  p.lineCap = 'round';
  p.stroke();
  p.globalAlpha = a;
}

export function disc(
  p: Painter,
  r: number,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha = 1,
): void {
  const a = p.globalAlpha;
  p.globalAlpha = a * alpha;
  p.beginPath();
  p.arc(x * r, y * r, radius * r, 0, TAU);
  p.fillStyle = color;
  p.fill();
  p.globalAlpha = a;
}

export function ring(
  p: Painter,
  r: number,
  x: number,
  y: number,
  radius: number,
  color: string,
  width: number,
  alpha = 1,
): void {
  const a = p.globalAlpha;
  p.globalAlpha = a * alpha;
  p.beginPath();
  p.arc(x * r, y * r, radius * r, 0, TAU);
  p.strokeStyle = color;
  p.lineWidth = width * r;
  p.stroke();
  p.globalAlpha = a;
}

/** An ellipse path (centre, radii, turned by `angle`). */
export function ellipse(
  p: Painter,
  r: number,
  x: number,
  y: number,
  rx: number,
  ry: number,
  angle = 0,
): void {
  p.save();
  p.translate(x * r, y * r);
  p.rotate(angle);
  p.scale(rx / ry, 1);
  p.beginPath();
  p.arc(0, 0, ry * r, 0, TAU);
  p.restore();
}

export function fillEllipse(
  p: Painter,
  r: number,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  angle = 0,
  alpha = 1,
): void {
  const a = p.globalAlpha;
  p.globalAlpha = a * alpha;
  ellipse(p, r, x, y, rx, ry, angle);
  p.fillStyle = color;
  p.fill();
  p.globalAlpha = a;
}

/** Clips to the ball, runs `body`, and restores. */
export function inBall(p: Painter, r: number, body: () => void): void {
  p.save();
  p.beginPath();
  p.arc(0, 0, r, 0, TAU);
  p.clip();
  body();
  p.restore();
}

/** A polygon grown outwards from its centroid by `by` (fractions of r): a stepped glow layer. */
export function grow(pts: readonly Pt[], by: number): Pt[] {
  const cx = pts.reduce((s, [x]) => s + x, 0) / pts.length;
  const cy = pts.reduce((s, [, y]) => s + y, 0) / pts.length;
  return pts.map(([x, y]) => {
    const dx = x - cx;
    const dy = y - cy;
    const d = Math.sqrt(dx * dx + dy * dy) || 1;
    return [x + (dx / d) * by, y + (dy / d) * by];
  });
}

/** A glow without gradients: the shape grown in a few steps at falling alpha. */
export function glow(
  p: Painter,
  r: number,
  pts: readonly Pt[],
  color: string,
  reach: number,
  strength: number,
  steps = 3,
): void {
  // Wide round strokes of the shape at falling alpha: a soft halo that follows its outline.
  for (let i = steps; i >= 1; i -= 1) {
    strokePoly(p, r, pts, color, (2 * reach * i) / steps, true, (strength / steps) * 0.9);
  }
  fillPoly(p, r, pts, color, strength * 0.5);
}

/** Mirror a point list across x = 0. */
export const mirror = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => [-x, y]);

/** Short parallel chisel strokes in a patch: centre, count, spacing, length, angle. */
export function chisel(
  p: Painter,
  r: number,
  x: number,
  y: number,
  count: number,
  gap: number,
  length: number,
  angle: number,
  color: string,
  width: number,
  alpha = 1,
): void {
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const a = p.globalAlpha;
  p.globalAlpha = a * alpha;
  p.beginPath();
  for (let i = 0; i < count; i += 1) {
    const o = (i - (count - 1) / 2) * gap;
    const cx = x - uy * o;
    const cy = y + ux * o;
    p.moveTo((cx - (ux * length) / 2) * r, (cy - (uy * length) / 2) * r);
    p.lineTo((cx + (ux * length) / 2) * r, (cy + (uy * length) / 2) * r);
  }
  p.strokeStyle = color;
  p.lineWidth = width * r;
  p.lineCap = 'round';
  p.stroke();
  p.globalAlpha = a;
}

/** A clump of moss: overlapping round tufts in two greens, with a few light dots. */
export function moss(
  p: Painter,
  r: number,
  tufts: readonly (readonly [number, number, number])[],
  dark: string,
  light: string,
  simple: boolean,
): void {
  for (const [x, y, s] of tufts) disc(p, r, x, y + s * 0.15, s, dark);
  for (const [x, y, s] of tufts) disc(p, r, x - s * 0.15, y - s * 0.05, s * 0.72, light);
  if (simple) return;
  for (const [x, y, s] of tufts) disc(p, r, x - s * 0.35, y - s * 0.3, s * 0.22, '#c5dd7a', 0.9);
}

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
