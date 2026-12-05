// The Pirate (balls4): a ship seen from above, its bow along the heading.
// The sim fires one cannonball out of EACH side at once, from midship (x = 0), square to the heading:
// so the two cannons a side straddle midship, and both sides flash and smoke on a broadside.
// Reloading, the barrels are run in; they run out as it reloads, all the way out when loaded.
import type { BallDesign, Painter } from '../types.ts';
import { RELOAD_TICKS as RELOAD } from '../../../sim/balls/pirate.ts';
import type { BallState } from '../../../sim/types.ts';
import { cannons, water } from './pirate-guns.ts';
import { clamp01, disc, fillPoly, type Pt, strokePoly } from './kit.ts';

const FLASH_TICKS = 14;

const WOOD_DARK = '#3f2513';
const HULL = '#6b4226';
const DECK = '#b9844f';
const PLANK = '#8a5a33';
const RAIL = '#dcae72';
const SAIL = '#f4ecd6';
const SAIL_SHADE = '#d6c7a0';
const FLAG = '#15171c';

export function pirateState(
  ball: BallState,
  tick: number,
): { out: number; since: number | undefined } {
  const s = ball.abilityState as { loadedAt?: number; firedAt?: number };
  const loadedAt = s.loadedAt ?? 0;
  const firedAt = s.firedAt ?? -1;
  const out = clamp01(1 - (loadedAt - tick) / RELOAD);
  const since = firedAt >= 0 && tick - firedAt < FLASH_TICKS ? tick - firedAt : undefined;
  return { out, since };
}

function hullPath(beam: number, bow: number, stern: number): Pt[] {
  return [
    [bow, 0],
    [bow - 0.18, beam * 0.62],
    [bow - 0.42, beam],
    [stern + 0.14, beam],
    [stern, beam * 0.78],
    [stern, -beam * 0.78],
    [stern + 0.14, -beam],
    [bow - 0.42, -beam],
    [bow - 0.18, -beam * 0.62],
  ];
}

/** A square sail seen from above: a spar across the ship, the canvas bellied forward. */
function sail(
  p: Painter,
  r: number,
  x: number,
  span: number,
  belly: number,
  color: string,
  shade: string,
  simple: boolean,
): void {
  p.beginPath();
  p.moveTo(x * r, -span * r);
  p.quadraticCurveTo((x + belly * 2) * r, 0, x * r, span * r);
  p.lineTo((x - 0.06) * r, span * r);
  p.quadraticCurveTo((x - 0.06 + belly * 1.2) * r, 0, (x - 0.06) * r, -span * r);
  p.closePath();
  p.fillStyle = color;
  p.fill();
  p.strokeStyle = WOOD_DARK;
  p.lineWidth = (simple ? 0.05 : 0.03) * r;
  p.lineJoin = 'round';
  p.stroke();
  if (!simple) {
    // The shaded lee of the canvas, and the spar.
    p.beginPath();
    p.moveTo(x * r, 0.1 * r);
    p.quadraticCurveTo((x + belly * 1.6) * r, 0.35 * span * r, x * r, span * r);
    p.lineTo((x - 0.05) * r, span * r);
    p.quadraticCurveTo((x - 0.05 + belly) * r, 0.4 * span * r, (x - 0.05) * r, 0.1 * r);
    p.closePath();
    p.fillStyle = shade;
    p.fill();
  }
  strokePoly(
    p,
    r,
    [
      [x - 0.06, -span - 0.04],
      [x - 0.06, span + 0.04],
    ],
    WOOD_DARK,
    simple ? 0.06 : 0.04,
  );
}

// A: a two-masted brig, cream sails, black flag at the masthead streaming back.
function pirateA(
  p: Painter,
  r: number,
  out: number,
  since: number | undefined,
  simple: boolean,
): void {
  const beam = 0.34;
  water(p, r, simple);
  // Bowsprit.
  strokePoly(
    p,
    r,
    [
      [0.7, 0],
      [0.98, 0],
    ],
    WOOD_DARK,
    simple ? 0.06 : 0.04,
  );
  const hull = hullPath(beam, 0.86, -0.78);
  fillPoly(p, r, hull, HULL);
  strokePoly(p, r, hull, WOOD_DARK, simple ? 0.07 : 0.045, true);
  // The deck inside the rail, its planks, and the raised quarterdeck aft.
  const deck = hullPath(beam - 0.07, 0.74, -0.72);
  fillPoly(p, r, deck, DECK);
  if (!simple) {
    for (const y of [-0.16, -0.08, 0, 0.08, 0.16])
      strokePoly(
        p,
        r,
        [
          [-0.7, y],
          [0.62 - Math.abs(y) * 1.2, y],
        ],
        PLANK,
        0.012,
        false,
        0.8,
      );
    strokePoly(p, r, deck, RAIL, 0.025, true, 0.9);
  }
  fillPoly(
    p,
    r,
    [
      [-0.72, -0.24],
      [-0.42, -0.27],
      [-0.42, 0.27],
      [-0.72, 0.24],
    ],
    RAIL,
  );
  strokePoly(
    p,
    r,
    [
      [-0.42, -0.27],
      [-0.42, 0.27],
    ],
    WOOD_DARK,
    simple ? 0.05 : 0.03,
  );
  if (!simple)
    fillPoly(
      p,
      r,
      [
        [-0.66, -0.1],
        [-0.52, -0.1],
        [-0.52, 0.1],
        [-0.66, 0.1],
      ],
      PLANK,
    );
  cannons(p, r, beam, out, since, simple);
  // Sails: fore and main.
  sail(p, r, 0.34, 0.5, 0.06, SAIL, SAIL_SHADE, simple);
  sail(p, r, -0.18, 0.62, 0.07, SAIL, SAIL_SHADE, simple);
  // Mast tops and the flag streaming back off the main.
  disc(p, r, 0.3, 0, simple ? 0.06 : 0.05, WOOD_DARK);
  disc(p, r, -0.22, 0, simple ? 0.07 : 0.055, WOOD_DARK);
  const flag: Pt[] = [
    [-0.24, -0.04],
    [-0.56, -0.08],
    [-0.5, 0.0],
    [-0.58, 0.07],
    [-0.24, 0.04],
  ];
  fillPoly(p, r, flag, FLAG);
  if (!simple) {
    disc(p, r, -0.38, 0, 0.032, SAIL);
    strokePoly(
      p,
      r,
      [
        [-0.45, -0.035],
        [-0.32, 0.035],
      ],
      SAIL,
      0.014,
    );
    strokePoly(
      p,
      r,
      [
        [-0.45, 0.035],
        [-0.32, -0.035],
      ],
      SAIL,
      0.014,
    );
  }
}

/**
 * The Pirate: a two-masted brig from above, bow along its heading, cream sails, a black flag
 * streaming from the main. Two cannons a side straddle midship, where its broadsides leave: run in
 * after a broadside, running out as it reloads, all the way out (a fuse lit) when loaded; on a
 * broadside both sides flash and recoil. Reduced motion: no flash or recoil. Its cannonballs fly
 * as grey iron (projectiles.ts).
 */
export const pirateDesign: BallDesign = {
  facing: 'velocity',
  shot: 'cannonball',
  draw(p, { ball, radius: r, tick, simple, still }) {
    const { out, since } = pirateState(ball, tick);
    pirateA(p, r, out, still === true ? undefined : since, simple);
  },
};
