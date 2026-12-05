import type { BallDefinition } from '../sim/types.ts';
import { designOf, drawWithDesigns } from './looks.ts';
import { ballColor } from './ball-colors.ts';
import { drawBall } from './draw.ts';
import { iconWorld } from './icon-look.ts';
import { theme } from './theme.ts';

/** Space around the ball inside the icon, as a fraction of its radius. */
const PADDING = 0.12;

/**
 * Draws one ball, exactly as the game draws it, filling a square canvas `cssSize` CSS pixels wide
 * (for the picker). Designs that face somewhere face up and to the right. At picker sizes the
 * game's simplified small-size design is used, as on a phone arena. Drawn again once the designs
 * come if they aren't here yet (looks.ts): until then nothing that holds an icon shows.
 */
export function drawBallIcon(
  canvas: HTMLCanvasElement,
  definition: BallDefinition,
  cssSize: number,
  isRepeat = false,
): void {
  drawWithDesigns(() => {
    paintIcon(canvas, definition, cssSize, isRepeat);
  });
}

function paintIcon(
  canvas: HTMLCanvasElement,
  definition: BallDefinition,
  cssSize: number,
  isRepeat: boolean,
): void {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, theme.maxPixelRatio);
  const pixels = Math.round(cssSize * pixelRatio);
  canvas.width = pixels;
  canvas.height = pixels;
  canvas.style.width = `${cssSize}px`;
  canvas.style.height = `${cssSize}px`;
  const ctx = canvas.getContext('2d');
  if (ctx === null) return;

  const { world, ball, still } = iconWorld(definition);

  const radiusCss = cssSize / 2 / (1 + PADDING);
  const scale = (radiusCss / ball.radius) * pixelRatio;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, pixels, pixels);
  ctx.setTransform(scale, 0, 0, scale, pixels / 2, pixels / 2);
  drawBall(ctx, world, ball, {
    color: ballColor(definition.color, isRepeat),
    isRepeat,
    flash: 0,
    heal: 0,
    design: designOf(definition.id),
    cssPixelsPerUnit: radiusCss / ball.radius,
    // A ready look is held still: no motion that hangs on the tick (icon-look.ts).
    ...(still ? { still } : {}),
  });
}
