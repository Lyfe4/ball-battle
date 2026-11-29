import { describe, expect, it } from 'vitest';
import { ARM, ARM_LOW, BROW, CURL, EYE, along } from './kraken.ts';

type Point = readonly [number, number];

/** The right eye and its brow as closed outlines, in fractions of r (the left mirrors them). */
function eyeOutline(): Point[] {
  const points: Point[] = [EYE.inner, EYE.outer];
  for (let i = 1; i < 40; i += 1) {
    const t = i / 40;
    const u = 1 - t;
    points.push([
      u * u * EYE.outer[0] + 2 * u * t * EYE.lid[0] + t * t * EYE.inner[0],
      u * u * EYE.outer[1] + 2 * u * t * EYE.lid[1] + t * t * EYE.inner[1],
    ]);
  }
  return points;
}

function inside(point: Point, polygon: readonly Point[]): boolean {
  let hit = false;
  for (const [[xj, yj], [xi, yi]] of edges(polygon)) {
    if (
      yi > point[1] !== yj > point[1] &&
      point[0] < ((xj - xi) * (point[1] - yi)) / (yj - yi) + xi
    ) {
      hit = !hit;
    }
  }
  return hit;
}

/** Each side of an outline, as its two ends. */
function edges(polygon: readonly Point[]): (readonly [Point, Point])[] {
  return polygon.map((end, i) => [polygon.at(i - 1) ?? end, end] as const);
}

/** How far `point` is from a filled outline: 0 inside it. */
function distanceTo(point: Point, polygon: readonly Point[]): number {
  if (inside(point, polygon)) return 0;
  let best = Infinity;
  for (const [[ax, ay], [bx, by]] of edges(polygon)) {
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(
      0,
      Math.min(1, ((point[0] - ax) * dx + (point[1] - ay) * dy) / (dx * dx + dy * dy)),
    );
    best = Math.min(best, Math.hypot(point[0] - ax - t * dx, point[1] - ay - t * dy));
  }
  return best;
}

/** Every inked point of the right arm at `share` risen, with the half-width of its stroke. */
function armInk(share: number): { point: Point; half: number }[] {
  const ink: { point: Point; half: number }[] = [];
  for (let i = 0; i <= 60; i += 1)
    ink.push({ point: along((share * i) / 60, 1), half: ARM.width / 2 });
  const [ex, ey] = along(share, 1);
  for (let i = 0; i < 48; i += 1) {
    const a = (i / 48) * Math.PI * 2;
    ink.push({
      point: [ex - CURL + Math.cos(a) * CURL, ey + Math.sin(a) * CURL],
      half: (ARM.width * 0.7) / 2,
    });
  }
  return ink;
}

/** Every pose of its rise, from just back (ARM_LOW) to fully risen, a hundredth at a time. */
const POSES = Array.from({ length: 101 }, (_, i) => ARM_LOW + ((1 - ARM_LOW) * i) / 100);

describe('the Kraken’s tentacles', () => {
  it('never cross its eyes or brows at any point of their rise', () => {
    const eye = eyeOutline();
    let closest = Infinity;
    for (const share of POSES) {
      for (const { point, half } of armInk(share)) {
        closest = Math.min(closest, distanceTo(point, eye) - half, distanceTo(point, BROW) - half);
      }
    }
    // A clear gap of at least 4% of r, so they read apart at phone size too.
    expect(closest).toBeGreaterThanOrEqual(0.04);
  });

  it('stay inside the ball at any point of their rise', () => {
    for (const share of POSES) {
      for (const { point, half } of armInk(share)) {
        expect(Math.hypot(point[0], point[1]) + half).toBeLessThanOrEqual(0.99);
      }
    }
  });
});
