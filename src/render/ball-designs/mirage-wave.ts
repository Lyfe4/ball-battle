// A wavering circle, shared by the Mirage's design (its pool) and its copy's outline on the court
// (mirage-copy.ts), which the first script draws: the design itself is in the looks' chunk (looks.ts).
import type { Painter } from './types.ts';

/**
 * A closed circle of radius `r` whose edge rises and falls `waves` times round by `reach` r,
 * turned by `phase` radians of wave: curves through the midpoints of `samples` points a wave (the
 * copy's wobbling outline, the pool's wavering edge).
 */
export function wavyCircle(
  p: Painter,
  r: number,
  waves: number,
  reach: number,
  phase: number,
  samples: number,
): void {
  const count = waves * samples;
  const at = (index: number): [number, number] => {
    const angle = (index / count) * Math.PI * 2;
    const radius = r * (1 + reach * Math.sin(angle * waves + phase));
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  };
  const mid = (index: number): [number, number] => {
    const [ax, ay] = at(index);
    const [bx, by] = at(index + 1);
    return [(ax + bx) / 2, (ay + by) / 2];
  };
  p.moveTo(...mid(0));
  for (let index = 1; index <= count; index++) p.quadraticCurveTo(...at(index), ...mid(index));
  p.closePath();
}
