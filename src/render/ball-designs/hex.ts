import { theme } from '../theme.ts';
import type { BallDesign } from './types.ts';
import { fillCircle } from '../circle.ts';
import { hexagonPath } from './hex-path.ts';

/**
 * The Hex (ADR 0049): a hexagon sigil in the dark accent with an open eye in the middle, the same
 * hexagon it leaves on the ball it curses. At small size the eye becomes a dot and the hexagon
 * thickens.
 */
export const hexDesign: BallDesign = {
  facing: 'none',
  draw(p, { radius: r, accent, simple }) {
    p.strokeStyle = accent;
    p.lineJoin = 'round';
    p.lineWidth = (simple ? 0.15 : theme.markLine) * r;
    hexagonPath(p, 0, 0, 0.6 * r);
    p.stroke();
    p.fillStyle = accent;
    if (simple) {
      fillCircle(p, 0, 0, 0.18 * r);
      return;
    }
    // An almond eye with a round pupil.
    p.save();
    p.scale(1, 0.55);
    fillCircle(p, 0, 0, 0.3 * r);
    p.restore();
    p.fillStyle = theme.highlight;
    fillCircle(p, 0, 0, 0.1 * r);
  },
};
