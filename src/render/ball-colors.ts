import { sideOf } from '../sim/side.ts';
import type { BallState, DefinitionLookup } from '../sim/types.ts';
import { theme } from './theme.ts';

/** A `#rrggbb` colour's red, green and blue (0 to 255), or undefined for anything else. */
function channelsOf(hex: string): readonly [number, number, number] | undefined {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (match?.[1] === undefined) return undefined;
  const value = Number.parseInt(match[1], 16);
  return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
}

/** `from` mixed towards `to` by `t` (0 = `from`, 1 = `to`), both `#rrggbb`; `from` if either isn't. */
export function mix(from: string, to: string, t: number): string {
  const a = channelsOf(from);
  const b = channelsOf(to);
  if (a === undefined || b === undefined) return from;
  const hex = a.map((value, i) =>
    Math.round(value + ((b[i] ?? value) - value) * t)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${hex.join('')}`;
}

/** Mixes a `#rrggbb` colour towards white by `amount` (0 = unchanged, 1 = white). */
export const lighten = (hex: string, amount: number): string => mix(hex, '#ffffff', amount);

/** A `#rrggbb` colour as `rgba(...)` at `alpha` (0 to 1), for gradients that fade it out. */
export function withAlpha(hex: string, alpha: number): string {
  const channels = channelsOf(hex);
  if (channels === undefined) return hex;
  return `rgba(${channels.join(', ')}, ${String(alpha)})`;
}

/**
 * True for a ball whose definition already appeared on an earlier side of the match, e.g. ball B in
 * a mirror match. Such balls are drawn in a lighter shade with a ring so the two can be told apart.
 * A half split off a ball (ADR 0059) is read as its side's first ball, so it keeps that ball's shade.
 */
export function isRepeatOfEarlierBall(balls: readonly BallState[], index: number): boolean {
  const ball = balls[index];
  if (ball === undefined) return false;
  const side = sideOf(ball);
  const first = balls.findIndex((other) => other.id === side);
  return balls
    .slice(0, first === -1 ? index : first)
    .some((other) => other.definitionId === ball.definitionId && sideOf(other) !== side);
}

/** The colour to draw a ball in: its definition's colour, lightened for a repeat. */
export function ballColor(baseColor: string, isRepeat: boolean): string {
  return isRepeat ? lighten(baseColor, theme.repeatLighten) : baseColor;
}

/**
 * The colour of the ball with `ballId`, as it is drawn (lighter for a repeat), for things it owns
 * such as projectiles and zones. Falls back to the theme's unknown colour so a bad id is visible.
 */
export function ownerColor(
  balls: readonly BallState[],
  definitions: DefinitionLookup,
  ballId: string,
): string {
  const index = balls.findIndex((ball) => ball.id === ballId);
  const owner = balls[index];
  const base = owner === undefined ? undefined : definitions.get(owner.definitionId)?.color;
  return ballColor(base ?? theme.unknownBall, isRepeatOfEarlierBall(balls, index));
}
