import { theme } from '../theme.ts';
import type { Painter } from './types.ts';

// The Hydra's necks, and the collar where each meets its head (ADR 0095).

type Point = readonly [number, number];

/** A neck: from below the frame to where its head sits, in fractions of r. */
export interface Neck {
  readonly base: Point;
  readonly joint: Point;
  /** Its width (fractions of r) at the bottom and where it meets the head; narrower between. */
  readonly width: number;
  /** How far it swings to the side on its way up (a gentle S), signed. */
  readonly bend: number;
  /** Which way its head faces: 1 right, -1 left. Its belly stripe is on that side. */
  readonly facing: number;
  /** A neck further back: darker, drawn first. */
  readonly back: boolean;
}

const STEPS = 18;

/** A point `t` of the way up a neck's centre line: an S between its base and its joint. */
function centre(neck: Neck, t: number): Point {
  const [bx, by] = neck.base;
  const [jx, jy] = neck.joint;
  const rise = by - jy;
  // Two controls swinging opposite ways make the S; the upper one comes in under the head.
  const c1: Point = [bx + neck.bend, by - rise * 0.38];
  const c2: Point = [jx - neck.bend * 0.7 - neck.facing * 0.04, jy + rise * 0.3];
  const u = 1 - t;
  return [
    u * u * u * bx + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * jx,
    u * u * u * by + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * jy,
  ];
}

/** Its width `t` of the way up: full at the bottom, slimmer in the middle, widening into the jaw. */
const widthAt = (neck: Neck, t: number): number => neck.width * (1.08 - 0.95 * t * (1 - t));

/** The neck's two edges, sampled up its length, and the unit normal at each step. */
function edges(neck: Neck): { left: Point[]; right: Point[]; normals: Point[]; points: Point[] } {
  const left: Point[] = [];
  const right: Point[] = [];
  const normals: Point[] = [];
  const points: Point[] = [];
  for (let i = 0; i <= STEPS; i += 1) {
    const t = i / STEPS;
    const [x, y] = centre(neck, t);
    const [ax, ay] = centre(neck, Math.max(0, t - 0.02));
    const [bx, by] = centre(neck, Math.min(1, t + 0.02));
    const length = Math.hypot(bx - ax, by - ay) || 1;
    const n: Point = [-(by - ay) / length, (bx - ax) / length];
    const half = widthAt(neck, t) / 2;
    left.push([x + n[0] * half, y + n[1] * half]);
    right.push([x - n[0] * half, y - n[1] * half]);
    normals.push(n);
    points.push([x, y]);
  }
  return { left, right, normals, points };
}

/**
 * One neck: a tapering S, filled (darker if it is further back) with a dark outline, a few scale
 * arcs across it and a pale belly stripe up its front, following the curve into the jaw.
 */
export function drawNeck(p: Painter, r: number, neck: Neck, accent: string, simple: boolean): void {
  const { left, right, normals, points } = edges(neck);
  p.beginPath();
  left.forEach(([x, y], i) => {
    if (i === 0) p.moveTo(x * r, y * r);
    else p.lineTo(x * r, y * r);
  });
  for (const [x, y] of [...right].reverse()) p.lineTo(x * r, y * r);
  p.closePath();
  p.fillStyle = neck.back ? theme.hydraNeckBack : theme.hydraNeck;
  p.fill();
  p.strokeStyle = accent;
  p.lineWidth = (simple ? 0.05 : 0.035) * r;
  p.lineJoin = 'round';
  p.stroke();
  if (simple || neck.back) return;
  // The belly stripe on the side the head faces, ending in the throat.
  const side = (i: number): number => {
    const n = normals[i] ?? [1, 0];
    return n[0] * neck.facing >= 0 ? 1 : -1;
  };
  p.beginPath();
  points.forEach(([x, y], i) => {
    const n = normals[i] ?? [1, 0];
    const off = (widthAt(neck, i / STEPS) / 2) * 0.55 * side(i);
    const px = (x + n[0] * off) * r;
    const py = (y + n[1] * off) * r;
    if (i === 0) p.moveTo(px, py);
    else p.lineTo(px, py);
  });
  p.strokeStyle = theme.hydraThroat;
  p.lineCap = 'round';
  p.lineWidth = neck.width * 0.24 * r;
  p.stroke();
  // Scale arcs across the neck, every few steps.
  p.strokeStyle = theme.hydraScale;
  p.lineWidth = 0.025 * r;
  p.beginPath();
  for (let i = 3; i < STEPS - 2; i += 3) {
    const [x, y] = points[i] ?? [0, 0];
    const n = normals[i] ?? [1, 0];
    const half = (widthAt(neck, i / STEPS) / 2) * 0.7;
    p.moveTo((x - n[0] * half) * r, (y - n[1] * half) * r);
    p.quadraticCurveTo(
      (x - n[1] * 0.04) * r,
      (y + n[0] * 0.04) * r,
      (x + n[0] * half) * r,
      (y + n[1] * half) * r,
    );
  }
  p.stroke();
}

/**
 * The collar where a neck meets its head, under the head: a frill of short spines fanned back
 * behind the jaw, so the neck flows into the skull with no seam. `size` is the head's.
 */
export function drawCollar(
  p: Painter,
  r: number,
  joint: Point,
  size: number,
  facing: number,
  accent: string,
): void {
  const [x, y] = joint;
  p.save();
  p.translate(x * r, y * r);
  p.scale(size * facing, size);
  p.beginPath();
  // Spines behind the back of the skull and jaw, from the top of the neck.
  for (const [ax, ay, tx, ty] of [
    [-0.07, 0.0, -0.24, -0.06],
    [-0.06, 0.08, -0.22, 0.13],
  ] as const) {
    p.moveTo(ax * r, (ay - 0.06) * r);
    p.quadraticCurveTo((ax + tx) * 0.5 * r, (ay - 0.05) * r, tx * r, ty * r);
    p.quadraticCurveTo((ax + tx) * 0.5 * r, (ay + 0.06) * r, ax * r, (ay + 0.06) * r);
    p.closePath();
  }
  p.fillStyle = theme.hydraFrill;
  p.fill();
  p.strokeStyle = accent;
  p.lineWidth = 0.025 * r;
  p.lineJoin = 'round';
  p.stroke();
  p.restore();
}
