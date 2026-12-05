// Whether a ball is drawn see-through (ADR 0026, 0049): a phased ball is, the Ghost's broken
// outline and faded body, unless its design is under ground (the Mole, ADR 0104), which is drawn
// solid, as earth. Pure and DOM-free, so the rule is tested in node.
import type { BallState, DefinitionLookup } from '../sim/types.ts';
import { theme } from './theme.ts';

/** The one part of a design this rule reads (ball-designs/types.ts). */
interface UndergroundFlag {
  readonly underground?: boolean;
}

export function drawnSeeThrough(
  ball: BallState | undefined,
  definitions: DefinitionLookup,
  designs: ReadonlyMap<string, UndergroundFlag>,
): boolean {
  if (ball === undefined) return false;
  const phased = definitions.get(ball.definitionId)?.phasedOf?.(ball) ?? false;
  return phased && designs.get(ball.definitionId)?.underground !== true;
}

/** Each ball's alpha by id: faded while it is drawn see-through, else whole (a smear's trail). */
export function seeThroughAlphaOf(
  balls: readonly BallState[],
  definitions: DefinitionLookup,
  designs: ReadonlyMap<string, UndergroundFlag>,
): (ballId: string) => number {
  return (ballId) =>
    drawnSeeThrough(
      balls.find(({ id }) => id === ballId),
      definitions,
      designs,
    )
      ? theme.phasedAlpha
      : 1;
}
