// The court-wide parts of Ra's flare, Poseidon's sea and a Hydra's new head (ADR 0095). They read
// sim state only, so they move only as the sim's clock does (ADR 0007).
import type { WorldState } from '../sim/types.ts';
import { drawHydraGrowth } from './hydra-effects.ts';
import { drawRaOver, drawRaUnder } from './ra-effects.ts';
import { drawSeaOver, drawSeaUnder } from './sea-effects.ts';

/** Under the balls: Poseidon's swell and water, Ra's gathering sparks and fizzle. */
export function drawCourtUnder(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  still: boolean,
): void {
  drawSeaUnder(ctx, world, still);
  drawRaUnder(ctx, world, still);
}

/** Over them: Ra's flare and scorch, Poseidon's foam and splash, a Hydra's new head. */
export function drawCourtOver(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  still: boolean,
): void {
  drawRaOver(ctx, world, still);
  drawSeaOver(ctx, world, still);
  drawHydraGrowth(ctx, world, still);
}
