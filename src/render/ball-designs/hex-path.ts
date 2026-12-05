// The Hex's hexagon, shared by its design and the curse's badge it leaves on a ball (curse.ts),
// which the first script draws: the design itself is in the looks' chunk (looks.ts).
import type { Painter } from './types.ts';

/** A hexagon of circumradius `size` around (x, y), pointy side up. */
export function hexagonPath(p: Painter, x: number, y: number, size: number): void {
  p.beginPath();
  for (let corner = 0; corner < 6; corner++) {
    const angle = -Math.PI / 2 + (corner * Math.PI) / 3;
    const cx = x + Math.cos(angle) * size;
    const cy = y + Math.sin(angle) * size;
    if (corner === 0) p.moveTo(cx, cy);
    else p.lineTo(cx, cy);
  }
  p.closePath();
}
