// The Pirate's water and guns (balls4): the wake round its hull and the cannons that run out and fire.
import type { Painter } from '../types.ts';
import { disc, fillPoly, inBall, strokePoly } from './kit.ts';

const FLASH_TICKS = 14;
const WOOD_DARK = '#3f2513';
const IRON = '#1f2228';
const IRON_LIT = '#677080';
const FOAM = '#d7f3f2';
const FLASH = '#fff1b0';
const FIRE = '#ffb02e';

/** Wake and bow wave on the water around the hull. */
export function water(p: Painter, r: number, simple: boolean): void {
  inBall(p, r, () => {
    strokePoly(
      p,
      r,
      [
        [-0.82, 0.3],
        [-1.1, 0.52],
      ],
      FOAM,
      simple ? 0.07 : 0.045,
      false,
      0.7,
    );
    strokePoly(
      p,
      r,
      [
        [-0.82, -0.3],
        [-1.1, -0.52],
      ],
      FOAM,
      simple ? 0.07 : 0.045,
      false,
      0.7,
    );
    if (!simple) {
      strokePoly(
        p,
        r,
        [
          [0.7, 0.32],
          [0.5, 0.5],
          [0.2, 0.6],
        ],
        FOAM,
        0.035,
        false,
        0.55,
      );
      strokePoly(
        p,
        r,
        [
          [0.7, -0.32],
          [0.5, -0.5],
          [0.2, -0.6],
        ],
        FOAM,
        0.035,
        false,
        0.55,
      );
      for (const [x, y] of [
        [-0.3, 0.82],
        [0.25, -0.86],
        [-0.55, -0.72],
        [0.55, 0.74],
      ] as const) {
        strokePoly(
          p,
          r,
          [
            [x - 0.08, y],
            [x, y - 0.03],
            [x + 0.08, y],
          ],
          FOAM,
          0.025,
          false,
          0.45,
        );
      }
    }
  });
}

/** Two cannons a side straddling midship: run out by `out`, recoiling and flashing on a broadside. */
export function cannons(
  p: Painter,
  r: number,
  beam: number,
  out: number,
  since: number | undefined,
  simple: boolean,
): void {
  const recoil = since === undefined ? 0 : Math.max(0, 1 - since / 6) * 0.07;
  const reach = 0.03 + 0.11 * out - recoil;
  for (const side of [-1, 1]) {
    for (const x of [-0.11, 0.11]) {
      const y0 = side * (beam - 0.1);
      const y1 = side * (beam + reach);
      // The gun port, then the barrel and its muzzle ring.
      fillPoly(
        p,
        r,
        [
          [x - 0.07, side * (beam - 0.02)],
          [x + 0.07, side * (beam - 0.02)],
          [x + 0.07, side * (beam + 0.03)],
          [x - 0.07, side * (beam + 0.03)],
        ],
        WOOD_DARK,
      );
      strokePoly(
        p,
        r,
        [
          [x, y0],
          [x, y1],
        ],
        IRON,
        simple ? 0.11 : 0.085,
      );
      if (!simple)
        strokePoly(
          p,
          r,
          [
            [x - 0.015, y0],
            [x - 0.015, y1 - side * 0.02],
          ],
          IRON_LIT,
          0.02,
          false,
          0.8,
        );
      disc(p, r, x, y1, simple ? 0.06 : 0.048, IRON);
      if (since !== undefined) {
        const k = 1 - since / FLASH_TICKS;
        disc(p, r, x, y1 + side * 0.05, 0.1 * k + 0.03, FIRE, k);
        disc(p, r, x, y1 + side * 0.04, 0.06 * k + 0.02, FLASH, k);
      }
    }
  }
  if (out >= 1 && since === undefined && !simple) {
    // Loaded: a lit fuse glints at the middle of each pair.
    for (const side of [-1, 1]) disc(p, r, 0, side * (beam - 0.06), 0.025, FIRE);
  }
}
