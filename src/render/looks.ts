// How each kind of ball looks (ball-designs/), as a chunk of its own: forty designs, about a fifth
// of the page's first script. The page asks for it as it starts (looks-lazy.ts), beside the font,
// and nothing that draws a ball shows before it has come (ADR 0094 and its 2026-12-06 addendum):
// the first paint and every move wait for it. Until then a ball is drawn as a plain disc, unseen
// (the stage is invisible until the first paint); the arena draws again once the designs are here,
// and so does every icon drawn before them (`drawWithDesigns`), so no plain disc is ever seen.
import type { BallDesign } from './ball-designs/types.ts';

export type BallDesigns = ReadonlyMap<string, BallDesign>;

const NONE: BallDesigns = new Map();
let designs: BallDesigns | undefined;
/** Draws made before the designs came, made again when they do (once each). */
let redraws: (() => void)[] = [];

/** Whether the designs are here. */
export const designsHere = (): boolean => designs !== undefined;

/** A kind of ball's design, by definition id: undefined (a plain disc) until the designs come. */
export const designOf = (id: string): BallDesign | undefined => designs?.get(id);

/** Every design there is now: none until the designs come. */
export const ballDesigns = (): BallDesigns => designs ?? NONE;

/** Draws now, and again once the designs come if they aren't here yet. */
export function drawWithDesigns(draw: () => void): void {
  draw();
  if (designs === undefined) redraws.push(draw);
}

/** The designs have come: every draw made without them is made again. */
export function useDesigns(found: BallDesigns): void {
  designs = found;
  const due = redraws;
  redraws = [];
  for (const draw of due) draw();
}
