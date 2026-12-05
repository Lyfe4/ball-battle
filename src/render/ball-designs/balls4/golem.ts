// The Golem (balls4). Stone that caps big hits: its moment is the eyes
// flaring as a big hit breaks on it (`glance`, the shared gold ring). Light from the upper left.
import type { BallDesign, Painter } from '../types.ts';
import { lowerFace, type Stone } from './golem-face.ts';
import { chisel, fillPoly, glow, inBall, mirror, moss, type Pt, strokePoly } from './kit.ts';

const EYE_GLOW = '#ff9a1f';
const EYE = '#ffc53d';
const EYE_CORE = '#fff4c7';
const MOSS_DARK = '#4b6a22';
const MOSS = '#7a9a34';

/** Two slanted eyes: a carved socket, the glow (stronger on a big hit), the slit and its hot core. */
function eyes(
  p: Painter,
  r: number,
  slit: readonly Pt[],
  core: readonly Pt[],
  stone: Stone,
  g: number,
  simple: boolean,
): void {
  for (const flip of [1, -1]) {
    const s = flip === 1 ? slit : mirror(slit);
    const c = flip === 1 ? core : mirror(core);
    glow(p, r, s, EYE_GLOW, (simple ? 0.08 : 0.11) + 0.14 * g, 0.42 + 0.5 * g);
    fillPoly(p, r, s, g > 0.5 ? EYE_CORE : EYE);
    strokePoly(p, r, c, g > 0 ? '#ffffff' : EYE_CORE, (simple ? 0.05 : 0.032) + 0.03 * g);
    if (!simple) strokePoly(p, r, s, stone.line, 0.022, true, 0.55);
  }
}

// ---------------------------------------------------------------------------------------------
// The carved head. A lintel brow in a stern V over two slanted eye slits, a nose block, cheek
// blocks with seams, a grim chevron mouth and a heavy chin; a crack down the crown, moss on the ledge.

const A_STONE: Stone = {
  lit: '#cdd5de',
  top: '#aeb8c3',
  shade: '#6c7784',
  deep: '#3d4550',
  line: '#262c34',
};
const A_BROW_LOW: Pt[] = [
  [-1.02, -0.3],
  [-0.17, -0.07],
  [0, -0.15],
  [0.17, -0.07],
  [1.02, -0.3],
];
const A_SLIT: Pt[] = [
  [0.14, 0.01],
  [0.6, -0.2],
  [0.56, -0.1],
  [0.19, 0.07],
];
const A_CORE: Pt[] = [
  [0.2, 0.03],
  [0.53, -0.13],
];
const A_CRACK: Pt[] = [
  [0.36, -1.02],
  [0.29, -0.83],
  [0.41, -0.72],
  [0.32, -0.55],
  [0.37, -0.45],
  [0.29, -0.33],
];
const A_CRACK_2: Pt[] = [
  [0.41, -0.72],
  [0.55, -0.66],
  [0.6, -0.72],
];

function golemA(p: Painter, r: number, g: number, simple: boolean): void {
  const s = A_STONE;
  inBall(p, r, () => {
    // The crown block, lit from the upper left, its right side turning away.
    fillPoly(
      p,
      r,
      [
        [-1, -1],
        [1, -1],
        [1, -0.5],
        [-1, -0.56],
      ],
      s.top,
    );
    fillPoly(
      p,
      r,
      [
        [0.5, -1],
        [1, -1],
        [1, -0.5],
        [0.62, -0.52],
      ],
      s.shade,
      0.55,
    );
    // The brow: a lintel with a lit bevel on top and its front face, its lower edge a stern V.
    const browTop: Pt[] = [
      [-1, -0.56],
      [1, -0.5],
    ];
    fillPoly(p, r, [...browTop, ...[...A_BROW_LOW].reverse()], s.shade);
    fillPoly(
      p,
      r,
      [
        [-1, -0.56],
        [1, -0.5],
        [1, -0.43],
        [-1, -0.48],
      ],
      s.lit,
    );
    fillPoly(
      p,
      r,
      [
        [0.17, -0.07],
        [0, -0.15],
        [0.02, -0.44],
        [1, -0.44],
        [1.02, -0.3],
      ],
      s.deep,
      0.35,
    );
    // The shadow it casts on the face.
    fillPoly(
      p,
      r,
      [...A_BROW_LOW, ...[...A_BROW_LOW].reverse().map(([x, y]): Pt => [x, y + 0.2])],
      s.deep,
      0.6,
    );
    lowerFace(p, r, s, simple);
    // Seams between the blocks.
    const seam = simple ? 0.05 : 0.028;
    strokePoly(
      p,
      r,
      [
        [-1, -0.56],
        [1, -0.5],
      ],
      s.line,
      seam,
    );
    strokePoly(p, r, A_BROW_LOW, s.line, seam + 0.01);
    strokePoly(
      p,
      r,
      [
        [-0.62, -0.18],
        [-0.6, 0.47],
        [-0.62, 0.5],
        [0.62, 0.5],
        [0.6, 0.47],
        [0.62, -0.18],
      ],
      s.line,
      seam,
    );
    if (!simple) {
      strokePoly(
        p,
        r,
        [
          [-0.6, 0.47],
          [-1, 0.53],
        ],
        s.line,
        seam,
      );
      strokePoly(
        p,
        r,
        [
          [0.6, 0.47],
          [1, 0.53],
        ],
        s.line,
        seam,
      );
      strokePoly(
        p,
        r,
        [
          [-0.52, 1.05],
          [-0.62, 0.5],
        ],
        s.line,
        seam,
      );
      strokePoly(
        p,
        r,
        [
          [0.52, 1.05],
          [0.62, 0.5],
        ],
        s.line,
        seam,
      );
      // Chisel marks.
      chisel(p, r, -0.28, -0.78, 4, 0.07, 0.14, -0.5, s.shade, 0.022, 0.7);
      chisel(p, r, 0.8, 0.12, 4, 0.07, 0.15, 1.2, s.line, 0.02, 0.5);
      chisel(p, r, -0.26, 0.86, 3, 0.07, 0.12, -0.3, s.shade, 0.02, 0.7);
      chisel(p, r, -0.84, 0.18, 3, 0.07, 0.12, 1.3, s.top, 0.02, 0.9);
    }
    // The crack down the crown, its far lip lit; glowing from inside as a big hit breaks.
    strokePoly(
      p,
      r,
      A_CRACK.map(([x, y]): Pt => [x + 0.03, y + 0.01]),
      s.lit,
      simple ? 0.03 : 0.02,
      false,
      0.8,
    );
    strokePoly(p, r, A_CRACK, s.line, simple ? 0.06 : 0.04);
    if (!simple) strokePoly(p, r, A_CRACK_2, s.line, 0.028);
    if (g > 0) strokePoly(p, r, A_CRACK, EYE, 0.03, false, g);
    // Moss on the brow's ledge and in a seam.
    moss(
      p,
      r,
      [
        [-0.78, -0.58, 0.09],
        [-0.62, -0.62, 0.12],
        [-0.46, -0.6, 0.09],
        [-0.33, -0.56, 0.06],
      ],
      MOSS_DARK,
      MOSS,
      simple,
    );
    if (!simple)
      moss(
        p,
        r,
        [
          [-0.62, 0.5, 0.06],
          [-0.55, 0.54, 0.045],
        ],
        MOSS_DARK,
        MOSS,
        true,
      );
  });
  // Sockets carved under the brow, then the eyes.
  for (const flip of [1, -1]) {
    const socket: Pt[] = [
      [0.1, 0.06],
      [0.64, -0.26],
      [0.62, -0.06],
      [0.16, 0.12],
    ];
    fillPoly(p, r, flip === 1 ? socket : mirror(socket), s.line, 0.85);
  }
  eyes(p, r, A_SLIT, A_CORE, s, g, simple);
}

/**
 * The Golem: a carved slate head. A lintel brow in a stern V over two slanted slit eyes, nose and
 * cheek blocks, a chevron mouth, a crack down the crown and moss on the ledge. A big hit breaking on
 * it (`glance`, its ability is `hitReduced`) flares the eyes and lights the crack from inside.
 * Nothing moves on its own, so reduced motion draws it the same.
 */
export const golemDesign: BallDesign = {
  facing: 'none',
  draw(p, { radius: r, simple, glance }) {
    golemA(p, r, glance ?? 0, simple);
  },
};
