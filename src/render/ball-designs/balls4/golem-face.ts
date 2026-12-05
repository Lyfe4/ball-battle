// The Golem's lower face (balls4): cheek blocks, the nose block, the jaw and the mouth, cut in stone.
import type { Painter } from '../types.ts';
import { fillPoly, strokePoly } from './kit.ts';

/** A stone's five tones, lit to deep, and its seam line. */
export interface Stone {
  readonly lit: string;
  readonly top: string;
  readonly shade: string;
  readonly deep: string;
  readonly line: string;
}

/** The carved blocks below the brow, lit from the upper left. */
export function lowerFace(p: Painter, r: number, s: Stone, simple: boolean): void {
  // Cheek blocks: the left lit, the right in shade, seams between.
  fillPoly(
    p,
    r,
    [
      [-1, -0.24],
      [-0.62, -0.16],
      [-0.6, 0.44],
      [-1, 0.5],
    ],
    s.lit,
    0.45,
  );
  fillPoly(
    p,
    r,
    [
      [0.62, -0.16],
      [1, -0.24],
      [1, 0.5],
      [0.6, 0.44],
    ],
    s.deep,
    0.45,
  );
  fillPoly(
    p,
    r,
    [
      [0.2, 0.1],
      [0.62, -0.1],
      [0.6, 0.44],
      [0.2, 0.42],
    ],
    s.shade,
    0.35,
  );
  // The nose block: lit and shaded planes, a dark base.
  fillPoly(
    p,
    r,
    [
      [-0.08, -0.12],
      [0, -0.12],
      [0, 0.34],
      [-0.18, 0.34],
    ],
    s.lit,
  );
  fillPoly(
    p,
    r,
    [
      [0, -0.12],
      [0.08, -0.12],
      [0.18, 0.34],
      [0, 0.34],
    ],
    s.shade,
  );
  fillPoly(
    p,
    r,
    [
      [-0.2, 0.33],
      [0.2, 0.33],
      [0.17, 0.4],
      [-0.17, 0.4],
    ],
    s.deep,
  );
  // The jaw: a heavy slab, the chin lit on its left.
  fillPoly(
    p,
    r,
    [
      [-0.62, 0.5],
      [0.62, 0.5],
      [0.52, 1.05],
      [-0.52, 1.05],
    ],
    s.top,
    0.5,
  );
  fillPoly(
    p,
    r,
    [
      [0.1, 0.5],
      [0.62, 0.5],
      [0.52, 1.05],
      [0.06, 1.05],
    ],
    s.shade,
    0.55,
  );
  // A grim mouth: a chevron cut, its lower lip catching the light.
  strokePoly(
    p,
    r,
    [
      [-0.32, 0.66],
      [0, 0.56],
      [0.32, 0.66],
    ],
    s.line,
    simple ? 0.08 : 0.06,
  );
  if (!simple)
    strokePoly(
      p,
      r,
      [
        [-0.3, 0.71],
        [0, 0.62],
      ],
      s.lit,
      0.022,
      false,
      0.8,
    );
}
