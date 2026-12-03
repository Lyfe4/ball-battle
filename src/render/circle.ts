// Whole circles, written once: a full turn in radians, and a circle filled or stroked as a path of
// its own (beginPath, the arc, then fill or stroke, in the context's current style). DOM-free, so
// a ball design's Painter (and its tests' fake) draws with it as the canvas does.

/** A full turn in radians: `ctx.arc(x, y, r, 0, TAU)` is a whole circle. */
export const TAU = Math.PI * 2;

/** What a circle needs of a context: the canvas's own, or a ball design's Painter. */
interface CirclePainter {
  beginPath(): void;
  arc(x: number, y: number, radius: number, start: number, end: number): void;
  fill(): void;
  stroke(): void;
}

/** A new path of one whole circle, filled. */
export function fillCircle(ctx: CirclePainter, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** A new path of one whole circle, stroked. */
export function strokeCircle(ctx: CirclePainter, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
}
